#include "codec.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Make an exact allocation. First count bytes, then print the lengths again.
 * The exercise bounds keep every piece and the total representable. */
packet baseline(const field *input, size_t count) {
    size_t bytes = (size_t)snprintf(NULL, 0, "*%zu\r\n", count);
    for (size_t i = 0; i < count; i++)
        bytes += (size_t)snprintf(NULL, 0, "$%zu\r\n", input[i].len) + input[i].len + 2;

    unsigned char *data = malloc(bytes);
    if (!data) return (packet){0};
    char tmp[32];
    int head = snprintf(tmp, sizeof tmp, "*%zu\r\n", count);
    memcpy(data, tmp, (size_t)head);
    size_t at = (size_t)head;
    for (size_t i = 0; i < count; i++) {
        int n = snprintf(tmp, sizeof tmp, "$%zu\r\n", input[i].len);
        memcpy(data + at, tmp, (size_t)n);
        at += (size_t)n;
        if (input[i].len) memcpy(data + at, input[i].data, input[i].len);
        at += input[i].len;
        data[at++] = '\r';
        data[at++] = '\n';
    }
    return (packet){data, at, bytes};
}
