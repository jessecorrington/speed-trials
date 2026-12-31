// Compile with a local header-only spdlog. Observe scratch capacity around each format call.
#include <spdlog/sinks/ringbuffer_sink.h>
#include <spdlog/pattern_formatter.h>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

struct counts {
    size_t grew = 0;
    size_t last_start = 0;
};
class observing_formatter : public spdlog::formatter {
    counts &result;
    spdlog::pattern_formatter standard{"%v"};

public:
    explicit observing_formatter(counts &result) : result(result) {}
    std::unique_ptr<spdlog::formatter> clone() const override {
        return std::make_unique<observing_formatter>(result);
    }
    void format(const spdlog::details::log_msg &msg, spdlog::memory_buf_t &dest) override {
        if (dest.size() != 0) throw std::runtime_error("dirty scratch");
        result.last_start = dest.capacity();
        standard.format(msg, dest);
        if (dest.capacity() > result.last_start) ++result.grew;
    }
};

static void run(const char *label, size_t length, size_t limit, bool mixed) {
    counts observed;
    spdlog::sinks::ringbuffer_sink_st sink(64);
    sink.set_formatter(std::make_unique<observing_formatter>(observed));
    std::vector<std::string> expected;
    for (size_t i = 0; i < 70; ++i) {
        std::string payload(mixed && i != 6 ? 9 : length, char('a' + i % 26));
        if (i == 8) payload[4] = '\0';
        sink.log(spdlog::details::log_msg{"fixture", spdlog::level::info, payload});
        expected.push_back(payload + spdlog::details::os::default_eol);
    }
    const size_t n = limit ? limit : 64;
    expected.erase(expected.begin(), expected.end() - n);
    auto result = sink.last_formatted(limit);
    if (result != expected) throw std::runtime_error("unexpected entry order or payload");
    sink.log(spdlog::details::log_msg{"fixture", spdlog::level::warn, "later"});
    if (result != expected) throw std::runtime_error("result aliased the sink");
    std::cout << "OBS|" << label << "|calls growing scratch|" << observed.grew << "\n";
    if (mixed)
        std::cout << "OBS|Capacity before last short line|bytes|" << observed.last_start << "\n";
}

int main() {
    run("64 long lines", 2048, 0, false);
    run("64 short lines", 9, 0, false);
    run("One long line", 2048, 1, false);
    run("Long then short", 2048, 0, true);
}
