/* Count actual object key hashes. The installed function forwards to the
 * library's normal hash. Do not compare hash values between processes. */
#include "json.h"
#include "linkhash.h"
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

#define REQUIRE(v) do { if (!(v)) { fprintf(stderr, "check failed at line %d\n", __LINE__); exit(1); } } while (0)
static lh_hash_fn *original;
static size_t hashes;

static unsigned long watch(const void *s)
{
    hashes++;
    return original(s);
}

static void check(struct json_object *root, const char *label, const char *path, int value)
{
    struct json_object *result = NULL;
    hashes = 0;
    REQUIRE(json_pointer_get(root, path, &result) == 0);
    REQUIRE(json_object_get_int(result) == value);
    printf("OBS|%s|key hashes|%zu\n", label, hashes);
}

int main(void)
{
    struct json_object *root = json_tokener_parse(
        "{\"user\":42,\"\":7,\"a/b\":8,\"~key\":9,\"none\":null,"
        "\"nested\":{\"k\":10},\"arr\":[11,null]}");
    struct json_object *other = NULL, *out = root;
    struct lh_table *map, *child;
    REQUIRE(root && json_object_object_get_ex(root, "nested", &other));
    map = json_object_get_object(root);
    child = json_object_get_object(other);
    original = map->hash_fn;
    REQUIRE(original == child->hash_fn);
    map->hash_fn = child->hash_fn = watch;
    check(root, "Plain member", "/user", 42);
    check(root, "Escaped slash", "/a~1b", 8);
    check(root, "Escaped tilde", "/~0key", 9);
    check(root, "Two levels", "/nested/k", 10);
    check(root, "Empty key", "/", 7);
    check(root, "Array member", "/arr/0", 11);
    errno = 0;
    REQUIRE(json_pointer_get(root, "/missing", &out) < 0 && errno == ENOENT && out == root);
    REQUIRE(json_pointer_get(root, "/none", &out) == 0 && out == NULL);
    REQUIRE(json_pointer_get(root, "/none", NULL) == 0);
    REQUIRE(json_pointer_get(root, "/arr/1", &out) == 0 && out == NULL);
    REQUIRE(json_pointer_get(root, "/arr/09", &out) < 0 && errno == EINVAL);
    REQUIRE(json_pointer_get(root, "user", &out) < 0 && errno == EINVAL);
    REQUIRE(json_pointer_get(root, "", &out) == 0 && out == root);
    map->hash_fn = child->hash_fn = original;
    json_object_put(root);
    return 0;
}
