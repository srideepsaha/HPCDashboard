#!/usr/bin/env python
import os, glob, psutil, numpy as np, xarray as xr
from dask.distributed import Client, LocalCluster, performance_report
from dask import config as dask_config
from zarr.codecs import BloscCodec, BloscCname, BloscShuffle
from contextlib import nullcontext

# ---------------- helpers ----------------
def _detect_mem_bytes():
    pbs = os.getenv("PBS_VMEM") or os.getenv("PBS_MEM")
    if pbs:
        s = pbs.strip().lower()
        try:
            if s.endswith("gb"): return int(s[:-2])*(1024**3)
            if s.endswith("mb"): return int(s[:-2])*(1024**2)
            return int(pbs)
        except Exception:
            pass
    for p in ("/sys/fs/cgroup/memory.max","/sys/fs/cgroup/memory.limit_in_bytes"):
        try:
            if os.path.exists(p):
                v = open(p).read().strip()
                if v.isdigit():
                    v = int(v)
                    if 0 < v < (1<<62): return v
        except Exception:
            pass
    return psutil.virtual_memory().total

def setup_dask_client(reserve_mem_gb=2.5, dashboard=False):
    """
    For PBS mem=8GB: keep worker around ~5.5GB so we always have headroom.
    """
    total = _detect_mem_bytes()
    total_gib = total/(1024**3)
    usable_gb = max(0.5, total_gib - reserve_mem_gb)  # ~8 - 2.5 = 5.5 GB
    limit_b = int(usable_gb*(1024**3))

    # Spill aggressively and self-protect before PBS kill
    dask_config.set({
        "distributed.worker.memory.target":    0.50,
        "distributed.worker.memory.spill":     0.60,
        "distributed.worker.memory.pause":     0.70,
        "distributed.worker.memory.terminate": 0.85,
        "distributed.worker.multiprocessing-method": "spawn",
    })

    # Ensure spills go to node-local JobFS
    jobfs = os.getenv("PBS_JOBFS")
    if jobfs and os.path.isdir(jobfs):
        os.environ.setdefault("DASK_TEMPORARY_DIRECTORY", os.path.join(jobfs, "dask"))

    threads = int(os.getenv("PBS_NCPUS", "2"))
    cluster = LocalCluster(
        n_workers=1,
        threads_per_worker=threads,
        processes=False,                 # single process reduces memory duplication
        memory_limit=limit_b,            # ~5.5 GB on an 8 GB allocation
        local_directory=os.getenv("DASK_TEMPORARY_DIRECTORY", "/tmp/dask"),
        dashboard_address=":0" if dashboard else None,
    )
    client = Client(cluster)
    print(f"Dask Workers: 1 | threads/worker: {threads} | processes: False")
    print(f"Mem (cgroup-aware): total ~{total_gib:.1f} GiB | per-worker limit ~{limit_b/(1024**3):.1f} GiB")
    return client, cluster

def cftime_to_datetime64(arr):
    out = np.empty(len(arr), dtype="datetime64[ns]")
    for i, t in enumerate(arr):
        if hasattr(t, "year") and hasattr(t, "month") and hasattr(t, "day"):
            out[i] = np.datetime64(f"{int(t.year):04d}-{int(t.month):02d}-{int(t.day):02d}"
                                   f"T{int(t.hour):02d}:{int(t.minute):02d}:{int(t.second):02d}")
        else:
            out[i] = np.datetime64(t)
    return out

def open_nc(path):
    # open WITHOUT chunks to avoid splitting file-native chunks; we’ll rechunk later
    try:
        coder = xr.coders.CFDatetimeCoder(use_cftime=True)
        ds = xr.open_dataset(path, engine="h5netcdf", decode_times=coder)
    except Exception:
        ds = xr.open_dataset(path, engine="h5netcdf", decode_times=True)
        ds = xr.decode_cf(ds, use_cftime=True)
    if "time" in ds.coords:
        tvals = ds["time"].values
        if getattr(tvals, "dtype", None) == object:
            ds = ds.assign_coords(time=("time", cftime_to_datetime64(tvals)))
        ds["time"].attrs.pop("calendar", None)
    return ds

def latlon_names(ds):
    for la in ("lat","latitude","y"):
        if la in ds.coords: break
    else: raise ValueError("No latitude coord found")
    for lo in ("lon","longitude","x"):
        if lo in ds.coords: break
    else: raise ValueError("No longitude coord found")
    return la, lo

def build_union_grid(files):
    lats, lons = [], []
    la = lo = None
    for f in files:
        ds = open_nc(f)
        if la is None or lo is None:
            la, lo = latlon_names(ds)
        if ds[la].ndim != 1 or ds[lo].ndim != 1:
            raise ValueError("Curvilinear (2D) lat/lon detected; remap before using this script.")
        # Only take coordinate arrays (tiny)
        lats.append(np.asarray(ds[la].values)); lons.append(np.asarray(ds[lo].values))
        ds.close()
    return la, lo, np.sort(np.unique(np.concatenate(lats))), np.sort(np.unique(np.concatenate(lons)))

def drop_calendar_attrs(ds):
    if "time" in ds.coords:
        ds["time"].attrs.pop("calendar", None)
    for v in ds.variables:
        ds[v].attrs.pop("calendar", None)
    return ds

# ---------------- main ----------------
if __name__ == "__main__":
    OUT_DIR = os.getenv("OUT_DIR","."); os.makedirs(OUT_DIR, exist_ok=True)
    client, cluster = setup_dask_client(reserve_mem_gb=2.5, dashboard=False)

    PATH_GLOB = os.getenv("INPUT_GLOB","/g/data/dk7/mjk563/data/oisst/*.nc")
    files = sorted(glob.glob(PATH_GLOB))
    if not files:
        raise FileNotFoundError(f"No files matched INPUT_GLOB={PATH_GLOB}")
    print(f"Matched {len(files)} file(s). Example: {files[0]}")

    # Build union grid so lat/lon shapes are identical
    lat_name, lon_name, LAT_UNION, LON_UNION = build_union_grid(files)

    zarr_out = os.path.join(OUT_DIR, "tests.zarr")
    if os.path.exists(zarr_out):
        import shutil; shutil.rmtree(zarr_out)

    # Zarr v3 compressor — lower clevel to reduce transient RAM
    compressor = BloscCodec(cname=BloscCname.zstd, clevel=2, shuffle=BloscShuffle.shuffle)

    perf_path = os.path.join(OUT_DIR, "perf_report.html")
    try:
        import bokeh  # noqa
        pr_ctx = performance_report(filename=perf_path)
    except Exception:
        pr_ctx = nullcontext()

    # Smaller time chunk to cap working set (good for 8 GB job)
    TIME_CHUNK = 32

    # ---- First write: create store
    first = open_nc(files[0]).sortby("time")
    first = first.reindex({lat_name: LAT_UNION, lon_name: LON_UNION}, copy=False)

    # Chunk after reindex — keep spatial dims whole, reduce time chunk; any extras to -1
    chunk_map = {lat_name: -1, lon_name: -1}
    if "time" in first.dims: chunk_map["time"] = TIME_CHUNK
    for d in first.dims:
        if d not in chunk_map:
            chunk_map[d] = -1
    first = first.chunk(chunk_map)
    first = drop_calendar_attrs(first)

    # encoding: only compressor; DO NOT set 'chunks' so writer uses dataset chunks
    encoding = {v: {"compressors": [compressor]} for v in first.data_vars}

    with pr_ctx:
        first.to_zarr(
            zarr_out,
            mode="w",
            zarr_format=3,
            consolidated=False,
            encoding=encoding,
            align_chunks=True,
        )

    # ---- Appends: same pattern, align chunks
    for f in files[1:]:
        ds_i = open_nc(f).sortby("time")
        ds_i = ds_i.reindex({lat_name: LAT_UNION, lon_name: LON_UNION}, copy=False)
        ds_i = ds_i.chunk(chunk_map)
        ds_i = drop_calendar_attrs(ds_i)
        ds_i.to_zarr(
            zarr_out,
            mode="a",
            zarr_format=3,
            consolidated=False,
            append_dim="time",
            align_chunks=True,
        )

    print(f"Wrote Zarr store to: {zarr_out}")
    if isinstance(pr_ctx, nullcontext):
        print("Performance report disabled (no bokeh).")
    else:
        print(f"Performance report: {perf_path}")
