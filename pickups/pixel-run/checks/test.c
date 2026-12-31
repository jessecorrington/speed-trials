#include <assert.h>
#include <stdio.h>
static int trials;
#define QOI_NO_STDIO
#define QOI_IMPLEMENTATION
#include "qoi.h"

static void check(int n, int mode, int c) {
    unsigned char in[4*250] = {0};
    qoi_desc desc = {(unsigned)n, 1, (unsigned char)c, 0}, out;
    for (int i = 0; i < n; i++) {
        unsigned x = mode == 0 ? 0 : mode == 1 ? (unsigned)i+1 : (unsigned)(i/6);
        in[c*i] = x*13;
        in[c*i+1] = x*33;
        in[c*i+2] = x*31;
        if (c == 4) in[c*i+3] = (unsigned char)(255-x);
    }
    int size = 0;
    void *encoded = qoi_encode(in, &desc, &size);
    assert(encoded);
    for (int k = 3; k <= 4; k++) {
        trials = 0;
        unsigned char *decoded = qoi_decode(encoded, size, &out, k);
        assert(decoded && out.width == (unsigned)n && out.height == 1 && out.channels == c);
        for (int i = 0; i < n; i++) {
            assert(memcmp(in+c*i, decoded+k*i, 3) == 0);
            if (k == 4) assert(decoded[k*i+3] == (c == 4 ? in[c*i+3] : 255));
        }
        if (n == 249 && c == 4 && k == 4) {
            const char *name = mode == 0 ? "Constant" : mode == 1 ? "Changing" : "Six at a time";
            printf("OBS|%s pixels|outer decode iterations|%d\n", name, trials);
            printf("OBS|%s payload|encoded chunk bytes|%d\n", name, size - 22);
        }
        free(decoded);
    }
    if (n == 1 && !mode) {
        ((unsigned char *)encoded)[14] = QOI_OP_RUN | 61;
        unsigned char *decoded = qoi_decode(encoded, size, &out, 4);
        assert(decoded && decoded[3] == 255);
        free(decoded);
    }
    assert(!qoi_decode(encoded, 7, &out, 4));
    free(encoded);
}

int main(void) {
    int lengths[] = {1, 2, 61, 62, 63, 124, 249};
    for (unsigned j = 0; j < sizeof(lengths)/sizeof(int); ++j)
        for (int m=0; m<3; m++) for (int c=3; c<=4; c++) check(lengths[j], m, c);
    return 0;
}
