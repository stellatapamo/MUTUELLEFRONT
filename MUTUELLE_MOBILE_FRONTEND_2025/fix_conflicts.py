import re

with open('src/screens/member/MemberDashboardScreen.tsx', 'r') as f:
    text = f.read()

# Split by markers manually to be safe
blocks = []
current = ""
state = "NORMAL"
head_text = ""
remote_text = ""
lines = text.split('\n')
for line in lines:
    if line.startswith('<<<<<<< HEAD'):
        blocks.append((state, current))
        current = ""
        state = "HEAD"
    elif line.startswith('======='):
        if state == 'HEAD':
            head_text = current
            current = ""
            state = "REMOTE"
        else:
            current += line + '\n'
    elif line.startswith('>>>>>>>'):
        if state == 'REMOTE':
            remote_text = current
            
            # Combine logic
            combined = ""
            # Heuristics for combining:
            if "import " in head_text and "import " in remote_text:
                combined = head_text + remote_text
            elif "useLoans" in head_text or "memberLoans" in head_text:
                combined = remote_text + head_text
            else:
                # If in doubt, take remote for everything, except if remote is empty
                if not remote_text.strip():
                    combined = head_text
                else:
                    combined = remote_text

            blocks.append(("CONFLICT", combined))
            current = ""
            state = "NORMAL"
        else:
            current += line + '\n'
    else:
        current += line + '\n'

blocks.append((state, current))

with open('src/screens/member/MemberDashboardScreen.tsx', 'w') as f:
    for block_type, content in blocks:
        if content.endswith('\n'):
            f.write(content)
        else:
            f.write(content + '\n')
