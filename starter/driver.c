#define _POSIX_C_SOURCE 200809L
#include "codec.h"
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#ifndef ENTRY
#define ENTRY baseline
#endif

static unsigned char pool[65536 + 128];
static uint32_t state;
static uint32_t next_word(void) {
    state ^= state << 13;
    state ^= state >> 17;
    state ^= state << 5;
    return state;
}
static void fail(const char *why) {
    fprintf(stderr, "trial failed: %s\n", why);
    exit(2);
}
static uint64_t clock_ns(void) {
    struct timespec t;
    if (clock_gettime(CLOCK_MONOTONIC, &t)) fail("monotonic clock");
    return (uint64_t)t.tv_sec * UINT64_C(1000000000) + (uint64_t)t.tv_nsec;
}
static void compare(const field *input, size_t count) {
    packet want = baseline(input, count);
    packet got = ENTRY(input, count);
    if (!want.data || !got.data || want.len != got.len ||
        got.capacity < got.len || memcmp(want.data, got.data, want.len)) {
        fprintf(stderr, "mismatch for %zu fields\n", count);
        fail("wire output");
    }
    free(got.data);
    free(want.data);
}

static void check(void) {
    static const unsigned char example[] = "*2\r\n$0\r\n\r\n$3\r\na\0b\r\n";
    field known[] = {{NULL, 0}, {(const unsigned char *)"a\0b", 3}};
    packet p = ENTRY(known, 2);
    if (!p.data || p.len != sizeof example - 1 || p.capacity < p.len ||
        memcmp(p.data, example, p.len)) fail("binary fixture");
    free(p.data);
    compare(NULL, 0);
    const size_t edges[] = {0,1,2,8,9,10,11,98,99,100,101,999,1000,9999,10000,65535,65536};
    field fields[64];
    unsigned char *copy = malloc(sizeof pool);
    if (!copy) fail("fixture allocation");
    memcpy(copy, pool, sizeof pool);
    for (size_t i = 0; i < 1024; i++) {
        size_t n = 1 + i % 64;
        for (size_t j = 0; j < n; j++) {
            size_t size = (j == 0 || i < 64)
                ? edges[(i/64 + j + i%64) % (sizeof edges / sizeof *edges)]
                : next_word() % 257;
            fields[j] = (field){size ? pool + next_word() % 128 : NULL, size};
        }
        compare(fields, n);
    }
    if (memcmp(pool, copy, sizeof pool)) fail("source changed");
    free(copy);
    puts("{\"check\":\"wire-1026\"}");
}

int main(int argc, char **argv) {
    if (argc != 3) fail("expected workload and seed");
    state = (uint32_t)strtoul(argv[2], NULL, 10);
    if (!state) state = 1;
    for (size_t i = 0; i < sizeof pool; i++) pool[i] = (unsigned char)next_word();
    if (!strcmp(argv[1], "verify")) { check(); return 0; }
    int large = !strcmp(argv[1], "large");
    int nine = !strcmp(argv[1], "nine");
    if (!large && !nine && strcmp(argv[1], "set")) fail("workload");
    size_t count = nine ? 9 : 3;
    size_t reps = nine ? 36000 : (large ? 20000 : 96000);
    unsigned char *values = large ? malloc(64 * (65536 + 128)) : NULL;
    if (large && !values) fail("payload allocation");
    field inputs[64][9];
    for (size_t k = 0; k < 64; k++) {
        inputs[k][0] = (field){(const unsigned char *)(nine ? "MSET" : "SET"), nine ? 4u : 3u};
        inputs[k][1] = (field){pool + next_word() % 128, 11};
        inputs[k][2] = (field){pool + next_word() % 128, large ? 65536u : 16u};
        if (large) {
            unsigned char *value = values + k*(65536+128) + next_word()%128;
            memcpy(value, inputs[k][2].data, 65536);
            inputs[k][2].data = value;
        }
        if (nine) {
            inputs[k][3] = (field){NULL, 0};
            for (size_t j = 4; j < count; j++)
                inputs[k][j] = (field){pool + next_word() % 128, next_word() % 122};
        }
        compare(inputs[k], count);
    }
    uint64_t bytes = 0, checksum = 0;
    uint64_t start = clock_ns();
    for (size_t i = 0; i < reps; i++) {
        packet p = ENTRY(inputs[i % 64], count);
        if (!p.data || !p.len || p.len > p.capacity) fail("packet");
        bytes += p.capacity;
        checksum += p.len + p.data[i % p.len];
        free(p.data);
    }
    uint64_t ns = clock_ns() - start;
    free(values);
    printf("{\"ops\":%zu,\"ns\":%" PRIu64 ",\"bytes\":%" PRIu64
           ",\"check\":\"%" PRIu64 "\"}\n", reps, ns, bytes, checksum);
    return 0;
}
