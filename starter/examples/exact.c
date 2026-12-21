#include "codec.h"
#include <stdlib.h>
#include <string.h>

static size_t digits(size_t n) {
    return 1u + (n >= 10) + (n >= 100) + (n >= 1000) + (n >= 10000);
}

static size_t prefix(unsigned char *p, unsigned char tag, size_t value, size_t width) {
    p[0] = tag;
    for (size_t i = width; i; i--) {
        p[i] = (unsigned char)('0' + value % 10);
        value /= 10;
    }
    p[width+1] = '\r';
    p[width+2] = '\n';
    return width + 3;
}

packet candidate(const field *input, size_t count) {
    unsigned char widths[64];
    size_t bytes = 3 + digits(count);
    for (size_t i = 0; i < count; i++) {
        widths[i] = (unsigned char)digits(input[i].len);
        bytes += widths[i] + 5 + input[i].len;
    }
    unsigned char *data = malloc(bytes);
    if (!data) return (packet){0};
    size_t at = prefix(data, '*', count, digits(count));
    for (size_t i = 0; i < count; i++) {
        at += prefix(data + at, '$', input[i].len, widths[i]);
        if (input[i].len) memcpy(data + at, input[i].data, input[i].len);
        at += input[i].len;
        data[at++] = '\r';
        data[at++] = '\n';
    }
    return (packet){data, at, bytes};
}
