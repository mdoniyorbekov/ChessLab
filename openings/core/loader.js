// The bundle script appends the precomputed record tuples and the compiled C++ module.
function createOpeningIndex(rows, encodedModule) {
    let wasm;
    let initialization;
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const records = rows.map(([eco, name, moves, uci], id) => ({
        id, eco, name, moves: moves.split(" "), uci: uci.split(" ")
    }));
    // Keep the JS bridge's temporary UTF-8 buffers scoped to one native call.
    function invoke(name, ...args) {
        const pointers = [];
        try {
            const values = args.map(value => {
                if (typeof value === "number") return value;
                const bytes = encoder.encode(value);
                const pointer = wasm.malloc(bytes.length + 1);
                if (!pointer) throw Error("Out of opening-index memory");
                pointers.push(pointer);
                const heap = new Uint8Array(wasm.memory.buffer, pointer, bytes.length + 1);
                heap.set(bytes);
                heap[bytes.length] = 0;
                return pointer;
            });
            return wasm[name](...values);
        } finally {
            for (const pointer of pointers) wasm.free(pointer);
        }
    }
    const ids = (name, value) => {
        const count = invoke(name, value);
        return Array.from(new Int32Array(wasm.memory.buffer, wasm.result_data(), count));
    };
    function positionKey(game) {
        const fields = game.fen().split(" ").slice(0, 4);
        if (fields[3] !== "-" && !game.moves({verbose:true}).some(m => m.flags.includes("e"))) fields[3] = "-";
        return fields.join(" ");
    }
    let path = [];
    const api = {
        records, positionKey,
        ready() {
            if (!initialization) initialization = (async () => {
                const bytes = Uint8Array.from(atob(encodedModule), c => c.charCodeAt(0));
                const module = await WebAssembly.compile(bytes);
                const wasi = {
                    environ_get: () => 0,
                    environ_sizes_get: (count, size) => {
                        const memory = new DataView(wasm.memory.buffer);
                        memory.setUint32(count, 0, true);
                        memory.setUint32(size, 0, true);
                        return 0;
                    },
                    fd_prestat_get: () => 8, fd_prestat_dir_name: () => 8,
                    fd_close: () => 8, fd_seek: () => 8, fd_write: () => 8,
                    proc_exit: code => { throw Error("Opening index exited (" + code + ")"); }
                };
                const instance = await WebAssembly.instantiate(module, {wasi_snapshot_preview1: wasi});
                wasm = instance.exports;
                wasm._initialize();
                const lessons = new Map((globalThis.CATALOG || []).map((lesson,i) => [lesson.name+'|'+lesson.moves.join(' '),i]));
                rows.forEach((row,id) => {
                    const lesson = lessons.get(row[1]+'|'+row[2]);
                    if (lesson !== undefined) wasm.add_lesson(id,lesson);
                    if (!invoke("add_line", row[3], row[4], id)) throw Error("Invalid opening row " + id);
                });
                rows = null;
                return api;
            })();
            return initialization;
        },
        lessonId: recordId => wasm.find_lesson(recordId),
        search: moves => ids("find_prefix", moves.join(" ")),
        recognize: game => ids("find_position", positionKey(game)),
        accepts: (move, options) => !!invoke("accepted_move", move, options.join(" ")),
        push(fen, moves, label = -1) {
            invoke("push_state", fen, moves.at(-1) || "", label);
            path = moves.slice();
        },
        pop() {
            if (!wasm.pop_state()) return null;
            const pointer = wasm.restored_fen();
            const heap = new Uint8Array(wasm.memory.buffer);
            const fen = decoder.decode(heap.subarray(pointer, heap.indexOf(0, pointer)));
            const uci = path.slice();
            path.pop();
            return {fen, uci, label: wasm.restored_label()};
        },
        clearHistory() { wasm.clear_states(); path = []; }
    };
    return api;
}
