#include "index.hpp"
#include <sstream>
using namespace oe;
static Index openings;
static History history;
static std::unordered_map<int,int> lessons;
static std::vector<int> result;
static State restored;
extern "C" {
void add_lesson(int record, int lesson) { lessons[record] = lesson; }
int find_lesson(int record) {
    auto match = lessons.find(record);
    return match == lessons.end() ? -1 : match->second;
}
int add_line(const char* line, const char* epd, int id) { return openings.insert(line,epd,id); }
int find_prefix(const char* line) { result = openings.search(line); return result.size(); }
int find_position(const char* epd) { result = openings.recognize(epd); return result.size(); }
const int* result_data() { return result.data(); }
void push_state(const char* fen, const char* lastMove, int label) {
    std::string token(lastMove);
    int node = openings.traverse(history.previousNode(), token.empty() ? "" : token+' ');
    history.push({fen,token,node,label});
}
int pop_state() { return history.pop(restored); }
const char* restored_fen() { return restored.fen.c_str(); }
int restored_label() { return restored.label; }
void clear_states() { history.clear(); }
int accepted_move(const char* candidate, const char* options) {
    std::vector<std::string> moves;
    std::istringstream input(options);
    for (std::string move; input >> move;) moves.push_back(move);
    return accepts(candidate, moves);
}
}
