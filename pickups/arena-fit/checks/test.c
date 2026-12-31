#include "Imaging.h"
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static unsigned resizes;
static void *count_resize(void *ptr, size_t n) {
    ++resizes;
    return realloc(ptr, n);
}
void *ImagingError_MemoryError(void) {
    abort();
}

#define realloc count_resize
#include "array_storage.inc"
#undef realloc

static void fill(int rows, int dirty, int align, int step) {
    struct ImagingMemoryInstance image = {0};
    char *lines[48] = {0};
    image.linesize = 256;
    image.ysize = rows;
    image.image = lines;
    ImagingDefaultArena.alignment = align;
    assert(rows <= 48 && ImagingAllocateArray(&image, &ImagingDefaultArena, dirty, 4096) == &image);
    for (int i = 0; i < rows; i++) {
        assert((uintptr_t)lines[i] % (unsigned)align == 0);
        if (!dirty) {
            for (int j = 0; j < image.linesize; j++) assert(lines[i][j] == 0);
        }
        memset(lines[i], 1 + i + step, (size_t)image.linesize);
    }
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < image.linesize; j++) assert(lines[i][j] == 1 + i + step);
    }
    image.destroy(&image);
    for (int i = 0; i < ImagingDefaultArena.blocks_cached; i++) {
        for (int j = 0; j < i; j++) {
            assert(ImagingDefaultArena.blocks_pool[i].ptr != ImagingDefaultArena.blocks_pool[j].ptr);
        }
    }
}

static void check(const char *name, int cache, int rows, int align) {
    ImagingMemoryArena arena = &ImagingDefaultArena;
    assert(!arena->blocks_cached);
    assert(ImagingMemorySetBlocksMax(arena, cache));
    fill(rows, 1, align, 0);
    resizes = 0;
    for (int step = 1; step <= 8; step++) fill(rows, step & 1, align, step);
    printf("OBS|%s|realloc calls|%u\n", name, resizes);
    size_t retained = 0;
    for (int i = 0; i < arena->blocks_cached; i++)
        retained += (size_t)arena->blocks_pool[i].size;
    printf("OBS|%s storage|cached bytes|%zu\n", name, retained);
    assert(ImagingMemorySetBlocksMax(arena, 0));
    assert(arena->stats_allocated_blocks == arena->stats_freed_blocks);
}

int main(void) {
    ImagingDefaultArena.block_size = 4096;
    check("Short tail", 2, 17, 1);
    check("Two full blocks", 2, 32, 1);
    check("Cache disabled", 0, 17, 1);
    check("One cached block", 1, 17, 1);
    check("Aligned rows", 2, 17, 16);
    check("Three blocks", 3, 35, 1);
    return 0;
}
