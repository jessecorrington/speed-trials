#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <assert.h>

static size_t largest, heap;
static void *tracked_malloc(size_t n) {
    heap += n;
    if (largest < n) largest = n;
    void *p = malloc(n);
    assert(p);
    return p;
}
#define malloc tracked_malloc
#define TESTING
#include "runq.c"
#undef malloc

static void init(QuantizedTensor *w, int size, int layers) {
    for (int l = 0; l < layers; ++l) {
        for (int i = 0; i < size; ++i)
            w[l].q[i] = ((i * 13 + 9*l) % 19) - 9;
        for (int i = 0; i < size / GS; ++i)
            w[l].s[i] = ((i % 11) + 1) * 0.002f;
    }
}

static void exercise(FILE *output, int shared, int group, int vocab) {
    Transformer t = {0};
    GS = group;
    Config cfg = {32, 64, 2, 4, 2, vocab, 9};
    t.config = cfg;
    t.fd = -1;
    t.data = MAP_FAILED;
    TransformerWeights *w = &t.weights;
    void *raw = calloc(1024, 1024);
    assert(raw);
    float *rms = raw;
    for (int i = 0; i < (2 * cfg.n_layers + 1) * cfg.dim; ++i) rms[i] = 1.0f;
    int8_t *codes = (int8_t *)(rms + (2 * cfg.n_layers + 1) * cfg.dim);
    QuantizedTensor embeddings = {codes, (float *)(codes + vocab * 32)};
    init(&embeddings, vocab * 32, 1);
    heap = largest = 0;
    memory_map_weights(w, &t.config, raw, shared);
    if (!shared) init(w->wcls, vocab * 32, 1);
    init(w->wq, 1024, 2);
    init(w->wk, 512, 2);
    init(w->wv, 512, 2);
    init(w->wo, 1024, 2);
    init(w->w1, 2048, 2);
    init(w->w2, 2048, 2);
    init(w->w3, 2048, 2);
    assert((w->q_tokens == w->wcls) == shared);
    if (group == 8 && shared) {
        printf("OBS|%d tokens|weight mapping heap bytes|%zu\n", vocab, heap);
        if (vocab == 256)
            printf("OBS|Quantized table and scales|mapped payload bytes|%zu\n",
                   (size_t)vocab * 32 + sizeof(float) * (vocab * 32 / GS));
    }
    malloc_run_state(&t.state, &t.config);
    int ids[] = {0, 1, vocab - 1, vocab / 2, 0, 1, 1, 3, vocab - 1};
    for (int i = 0; i < 9; ++i) {
        float *logits = forward(&t, ids[i], i);
        for (int j = 0; j < vocab; ++j) assert(isfinite(logits[j]));
        assert(fwrite(logits, sizeof(float), vocab, output) == (size_t)vocab);
    }
    free_transformer(&t);
    free(raw);
}

int main(void) {
    FILE *out = fopen("results.bin", "wb");
    assert(out);
    for (int i = 0; i <= 1; ++i) {
        exercise(out, i, 4, 8);
        exercise(out, i, 8, 8);
        exercise(out, i, 8, 256);
        exercise(out, i, 16, 256);
    }
    assert(fclose(out) == 0);
}
