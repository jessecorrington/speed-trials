#include <assert.h>
#include <stdint.h>
#include <stdio.h>
static unsigned trialReads;
#define TESTING
#include "run.c"
static void run(int count, int n) {
    float x[257], w[32*257], out[34] = {0};
    for (int j = 0; j < n; ++j) x[j] = (float)((j*13)%103-59)/21.0f;
    for (int i = 0; i < count*n; ++i) w[i] = (float)((i*17)%79-34)/13.0f;
    out[0] = out[count+1] = -1;
    trialReads = 0;
    matmul(out+1, x, w, n, count);
    for (int i = 0; i < count; ++i) {
        float ref = 0;
        for (int j = 0; j < n; ++j) ref += x[j] * w[i*n+j];
        assert(out[i+1] == ref);
    }
    assert(out[0]==-1 && out[count+1]==-1);
    if (n==257) printf("OBS|%d output rows|input vector element visits|%u\n", count, trialReads);
}
int main(void) {
    for(int n=0; n<13; ++n) for(int d=0; d<10; ++d) run(d,n);
    run(3,257);
    run(16,257);
    run(17,257);
    return 0;
}
