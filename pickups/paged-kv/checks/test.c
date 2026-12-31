#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <assert.h>

static size_t allocated;
static void *tracked(size_t items, size_t stride) {
    allocated += items * stride;
    void *p = calloc(items, stride);
    assert(p);
    return p;
}
#define calloc tracked
#define TESTING
#include "run.c"
#undef calloc

static void exercise(FILE *f, int kv, int len, int dim, int width, int tied) {
    Config c = {dim, width, 2, 4, kv, 16, len};
    Transformer t = {0};
    t.config = c;
    float *weights = calloc(1 << 18, sizeof(float));
    assert(weights);
    for (int i = 0; i < (1 << 18); ++i) weights[i] = (float)(((i * 131) % 37) - 18) / 64;
    memory_map_weights(&t.weights, &t.config, weights, tied);
    allocated = 0;
    malloc_run_state(&t.state, &t.config);
    for (int i = 0; i < len; ++i) {
        float *values = forward(&t, (i * 11 + 2) % 16, i);
        for (int j = 0; j < c.vocab_size; ++j) assert(isfinite(values[j]));
        assert(fwrite(values, sizeof(float), c.vocab_size, f) == (size_t)c.vocab_size);
        if (len == 97 && (i == 0 || i == 31 || i == 32 || i == 96)) {
            size_t fixed = sizeof(float) * (4 * dim + 2 * width + 4 * len + 16);
            assert(allocated > fixed);
            printf("OBS|Position %d|KV and page table bytes|%zu\n", i + 1, allocated - fixed);
        }
    }
    // Starting a shorter independent sequence must also preserve the new prefix.
    for (int i = 0; i < 3 && i < len; ++i) {
        float *values = forward(&t, (i + 4) % 16, i);
        assert(fwrite(values, sizeof(float), c.vocab_size, f) == (size_t)c.vocab_size);
    }
    free_run_state(&t.state);
    free(weights);
}

int main(void) {
    FILE *f = fopen("results.bin", "wb");
    assert(f);
    exercise(f, 2, 97, 32, 64, 1);
    exercise(f, 1, 31, 32, 16, 0);
    exercise(f, 4, 32, 16, 32, 1);
    exercise(f, 2, 33, 32, 64, 0);
    exercise(f, 1, 1, 16, 16, 0);
    assert(fclose(f) == 0);
}
