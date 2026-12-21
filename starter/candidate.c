#include "codec.h"
#include <stdlib.h>
#include <string.h>

/* Replace the delegation below. See baseline.c for the wire format.
 * Run python3 play.py after each change. The starter should be a tie. */
packet candidate(const field *input, size_t count) {
    return baseline(input, count);
}
