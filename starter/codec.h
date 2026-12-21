#ifndef TRIAL_CODEC_H
#define TRIAL_CODEC_H

#include <stddef.h>

/* Exercise inputs: 0..64 fields of 0..65536 bytes. Empty data may be NULL.
 * Output is binary, with no terminator. Ownership passes to the caller.
 * Report the exact number of bytes requested for the result in capacity.
 * On allocation failure return a zeroed packet. No hidden persistent storage. */
typedef struct { const unsigned char *data; size_t len; } field;
typedef struct { unsigned char *data; size_t len, capacity; } packet;

packet baseline(const field *input, size_t count);
packet candidate(const field *input, size_t count);
#endif
