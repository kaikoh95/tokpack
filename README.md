# tokpack

Token-Budget Context Packer — pack a directory's source files into a single token-budgeted output, ready to pipe into an LLM.

## Install

```bash
npm link   # or npm install -g .
```

## Usage

```bash
tokpack ./src --budget 8000
tokpack ./my-project -b 4000 | pbcopy   # copy to clipboard
tokpack . --budget 16000 > context.txt  # save to file
```

## How it works

1. Walks the directory (skips `node_modules`, `.git`, binaries, etc.)
2. Ranks files by extension priority: `.ts/.js` → `.py` → `.md` → others
3. Packs files smallest-first (within priority) with fenced code block markers
4. Stops when the token budget is exhausted
5. Uses simple estimation: **1 token ≈ 4 characters**

## Output format

````
```src/index.ts
<file contents>
```

```src/utils.ts
<file contents>
```
````

Stats are written to stderr so they don't pollute piped output.

## License

MIT
