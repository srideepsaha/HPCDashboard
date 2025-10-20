#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <time.h>

/*
  Distributed Monte Carlo π estimator.

  Each rank throws `samples_per_chunk` darts per iteration,
  repeats for `num_chunks` iterations, does an MPI_Reduce each
  iteration, and optionally sleeps `sleep_ms` to stretch runtime.

  Usage:
    mpirun -np <ranks> ./mpi_pi [samples_per_chunk] [num_chunks] [sleep_ms]

  Defaults (safe-ish but not instant): 50M samples/chunk, 50 chunks, 0 ms sleep
  Increase any of these to make it run longer.
*/

static uint64_t rng64(uint64_t *state) {
  // xorshift64*
  uint64_t x = *state;
  x ^= x >> 12;
  x ^= x << 25;
  x ^= x >> 27;
  *state = x;
  return x * 2685821657736338717ULL;
}

static double drand(uint64_t *state) {
  // map to (0,1)
  return (rng64(state) >> 11) * (1.0/9007199254740992.0); // 53 bits
}

static void sleep_ms(int ms) {
  if (ms <= 0) return;
  struct timespec t;
  t.tv_sec  = ms / 1000;
  t.tv_nsec = (long)(ms % 1000) * 1000000L;
  nanosleep(&t, NULL);
}

int main(int argc, char* argv[]) {
  MPI_Init(&argc, &argv);

  int world_size = 0, rank = 0;
  MPI_Comm_size(MPI_COMM_WORLD, &world_size);
  MPI_Comm_rank(MPI_COMM_WORLD, &rank);

  // Parse args
  uint64_t samples_per_chunk = (argc > 1) ? strtoull(argv[1], NULL, 10) : 50000000ULL; // 50M
  int       num_chunks       = (argc > 2) ? atoi(argv[2]) : 50;                        // 50 iters
  int       sleep_per_chunk  = (argc > 3) ? atoi(argv[3]) : 0;                         // ms

  if (rank == 0) {
    printf("MPI π estimator: ranks=%d, samples/chunk=%llu, chunks=%d, sleep_ms=%d\n",
           world_size, (unsigned long long)samples_per_chunk, num_chunks, sleep_per_chunk);
    fflush(stdout);
  }

  // Seed RNG uniquely per rank
  uint64_t seed = 1469598103934665603ULL ^ (uint64_t)rank ^ (uint64_t)time(NULL);

  double start_all = MPI_Wtime();
  uint64_t global_in = 0;
  uint64_t global_tot = 0;

  for (int c = 1; c <= num_chunks; ++c) {
    uint64_t in = 0;
    for (uint64_t i = 0; i < samples_per_chunk; ++i) {
      double x = drand(&seed);
      double y = drand(&seed);
      if (x*x + y*y <= 1.0) ++in;
    }

    uint64_t chunk_in = 0, chunk_tot = samples_per_chunk * (uint64_t)world_size;

    // Reduce per-chunk counts to rank 0
    MPI_Reduce(&in, &chunk_in, 1, MPI_UINT64_T, MPI_SUM, 0, MPI_COMM_WORLD);

    if (rank == 0) {
      global_in  += chunk_in;
      global_tot += chunk_tot;
      double pi_est = 4.0 * (double)global_in / (double)global_tot;
      double elapsed = MPI_Wtime() - start_all;
      printf("[iter %5d/%5d] pi ≈ %.9f   elapsed=%.2fs   darts=%.3e\n",
             c, num_chunks, pi_est, elapsed, (double)global_tot);
      fflush(stdout);
    }

    // Optional pacing to extend runtime
    sleep_ms(sleep_per_chunk);
  }

  if (rank == 0) {
    double pi_est = 4.0 * (double)global_in / (double)global_tot;
    double elapsed = MPI_Wtime() - start_all;
    printf("DONE: pi ≈ %.12f   total darts=%.3e   time=%.2fs\n",
           pi_est, (double)global_tot, elapsed);
  }

  MPI_Finalize();
  return 0;
}