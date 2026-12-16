#pragma once
#include <algorithm>
#include <cctype>
#include <memory>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

namespace oe {
struct Node {
    std::unordered_map<char, unsigned> children;
    std::vector<int> terminals;
};
inline bool validMove(const std::string& move) {
    if (move.size() != 4 && move.size() != 5) return false;
    for (int i : {0, 2}) {
        if (move[i] < 'a' || move[i] > 'h' || move[i+1] < '1' || move[i+1] > '8') return false;
    }
    if (move.substr(0,2) == move.substr(2,2)) return false;
    return move.size() == 4 || std::string("qrbn").find(move[4]) != std::string::npos;
}
inline bool validLine(const std::string& line) {
    if (line.empty() || line.back() == ' ') return false;
    size_t start = 0;
    while (start < line.size()) {
        auto end = line.find(' ', start);
        if (!validMove(line.substr(start, end - start))) return false;
        if (end == std::string::npos) break;
        start = end + 1;
    }
    return true;
}
class Index {
    std::vector<Node> nodes{1};
    std::unordered_map<std::string, std::vector<int>> positions;
    void collect(unsigned node, std::vector<int>& ids) const {
        const auto& item = nodes[node];
        ids.insert(ids.end(), item.terminals.begin(), item.terminals.end());
        for (const auto& edge : item.children) collect(edge.second, ids);
    }
public:
    bool insert(const std::string& line, const std::string& epd, int id) {
        if (!validLine(line)) return false;
        unsigned current = 0;
        // A trailing delimiter makes a four-character prefix a whole move,
        // keeping promotion tokens distinct from unpromoted pawn moves.
        for (char c : line + ' ') {
            auto link = nodes[current].children.find(c);
            if (link != nodes[current].children.end()) current = link->second;
            else {
                unsigned next = static_cast<unsigned>(nodes.size());
                nodes[current].children.emplace(c, next);
                nodes.emplace_back();
                current = next;
            }
        }
        nodes[current].terminals.push_back(id);
        if (!epd.empty()) positions[epd].push_back(id);
        return true;
    }
    int traverse(int current, const std::string& text) const {
        if (current < 0) return -1;
        for (char c : text) {
            auto link = nodes[current].children.find(c);
            if (link == nodes[current].children.end()) return -1;
            current = static_cast<int>(link->second);
        }
        return current;
    }
    int prefixNode(const std::string& prefix) const {
        return traverse(0, prefix.empty() ? "" : prefix + ' ');
    }
    std::vector<int> search(const std::string& prefix) const {
        std::vector<int> result;
        int node = prefixNode(prefix);
        if (node >= 0) collect(static_cast<unsigned>(node), result);
        return result;
    }
    std::vector<int> recognize(const std::string& epd) const {
        auto match = positions.find(epd);
        return match == positions.end() ? std::vector<int>{} : match->second;
    }
    size_t storageEstimate() const {
        size_t bytes = sizeof(Index) + nodes.capacity()*sizeof(Node);
        for (const auto& node : nodes) {
            bytes += node.terminals.capacity()*sizeof(int);
            if (!node.children.empty()) bytes += node.children.bucket_count()*sizeof(void*);
            bytes += node.children.size()*(sizeof(std::pair<const char,unsigned>)+sizeof(void*));
        }
        return bytes;
    }
    size_t nodeCount() const { return nodes.size(); }
    size_t edgeCount() const { return nodes.size()-1; }
};
inline std::vector<int> linear(const std::vector<std::string>& lines, const std::string& prefix) {
    std::vector<int> ids;
    for (size_t i = 0; i < lines.size(); ++i) {
        const auto& line = lines[i];
        if (prefix.empty() || (line.compare(0, prefix.size(), prefix) == 0 &&
            (line.size() == prefix.size() || line[prefix.size()] == ' '))) ids.push_back(i);
    }
    return ids;
}
struct State {
    std::string fen, lastMove;
    int node = 0, label = -1;
};
class History {
    struct Entry { State state; std::unique_ptr<Entry> previous; };
    std::unique_ptr<Entry> top;
public:
    ~History() { clear(); }
    void push(State state) {
        top = std::make_unique<Entry>(Entry{std::move(state), std::move(top)});
    }
    bool pop(State& state) {
        if (!top) return false;
        state = std::move(top->state);
        top = std::move(top->previous);
        return true;
    }
    int previousNode() const { return top ? top->state.node : 0; }
    void clear() { State unused; while (pop(unused)) {} }
};
inline bool accepts(const std::string& move, const std::vector<std::string>& options) {
    return validMove(move) && std::find(options.begin(), options.end(), move) != options.end();
}
} // namespace oe
