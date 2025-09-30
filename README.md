# Usage Checker for .env file for Python in VS Code

## Features
- Highlighting of keys used in code missing in the `.env` file
- 2 options for usage - `os.getenv("KEY")`, `os.environ["KEY"]`
- Display of the number of `missing` and `unused` keys in the status bar
- Quick Fix for missing keys: `Add KEY to .env`.
- New command for an immediate refresh: `Env: Re-scan project`.

## Try the Checker yourself

1. Install dependencies:
```
npm i
```

2. Build tool:
```
npm run build
```

3. Open the main directory of `.env Usage Checker` in VS Code.
4. Open the `Extension Development Host` by pressing the `F5` key on your keyboard.

Now you should be able to see the updated status bar in the bottom left corner with `missing` and `unused` counters present and use the `.env Usage Checker` however you wish.

## Sample project

`.env` content:
```bash
API_URL=https://example.com
TOKEN=abc
```

`main.py` content:
```python
import os
print(os.getenv("TOKEN"))
print(os.environ["NOT_DEFINED"])
```

`missing` and `unused` counters in the status bar should update based on the contents of the `.env` and `main.py` files.