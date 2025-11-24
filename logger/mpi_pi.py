from mpi4py import MPI
import numpy as np
import sys
import time

"""
Distributed Monte Carlo π estimator (Python version).

Usage:
  mpirun -np <ranks> python mpi_pi.py [samples_per_chunk] [num_chunks] [sleep_ms]
"""

def main():
    comm = MPI.COMM_WORLD
    rank = comm.Get_rank()
    size = comm.Get_size()

    # Parse args
    samples_per_chunk = int(sys.argv[1]) if len(sys.argv) > 1 else 50_000_000
    num_chunks        = int(sys.argv[2]) if len(sys.argv) > 2 else 50
    sleep_ms          = int(sys.argv[3]) if len(sys.argv) > 3 else 0

    if rank == 0:
        print(
            f"MPI π estimator (Python): ranks={size}, samples/chunk={samples_per_chunk}, "
            f"chunks={num_chunks}, sleep_ms={sleep_ms}"
        )
        sys.stdout.flush()

    # RNG seed per rank
    rng = np.random.default_rng(seed=int(time.time()) ^ rank)

    global_in = 0
    global_tot = 0
    start_time = MPI.Wtime()

    for chunk in range(1, num_chunks + 1):
        # Generate uniform points in bulk for speed
        x = rng.random(samples_per_chunk)
        y = rng.random(samples_per_chunk)
        in_circle = np.count_nonzero(x*x + y*y <= 1.0)

        # Reduce to rank 0
        total_in = comm.reduce(in_circle, op=MPI.SUM, root=0)
        total_samples = samples_per_chunk * size

        if rank == 0:
            global_in += total_in
            global_tot += total_samples
            pi_est = 4.0 * (global_in / global_tot)
            elapsed = MPI.Wtime() - start_time
            print(
                f"[iter {chunk:5d}/{num_chunks:5d}] pi ≈ {pi_est:.9f}   "
                f"elapsed={elapsed:.2f}s   darts={global_tot:.3e}"
            )
            sys.stdout.flush()

        # Optional sleep to stretch runtime
        if sleep_ms > 0:
            time.sleep(sleep_ms / 1000.0)

    # Final output
    if rank == 0:
        pi_est = 4.0 * (global_in / global_tot)
        elapsed = MPI.Wtime() - start_time
        print(
            f"DONE: pi ≈ {pi_est:.12f}   total darts={global_tot:.3e}   time={elapsed:.2f}s"
        )

if __name__ == "__main__":
    main()
