#include "codec.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Reserve room for the widest length prefix instead of counting digits.
 * This is a real speed/space trade. Its extra capacity breaks this trial's budget. */
packet candidate(const field *input, size_t count) {
    size_t bytes = 8;
    for (size_t i = 0; i < count; i++) bytes += 8 + input[i].len + 2;
    unsigned char *data = malloc(bytes);
    if (!data) return (packet){0};
    size_t at = (size_t)snprintf((char *)data, bytes, "*%zu\r\n", count);
    for (size_t i = 0; i < count; i++) {
        at += (size_t)snprintf((char *)data + at, bytes - at, "$%zu\r\n", input[i].len);
        if (input[i].len) memcpy(data + at, input[i].data, input[i].len);
        at += input[i].len;
        data[at++] = '\r';
        data[at++] = '\n';
    }
    return (packet){data, at, bytes};
}
