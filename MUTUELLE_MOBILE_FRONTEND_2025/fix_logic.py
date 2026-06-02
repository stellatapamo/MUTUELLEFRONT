import re

with open('src/screens/member/MemberDashboardScreen.tsx', 'r') as f:
    text = f.read()

lines = text.split('\n')
moved_logic_start = None
derived_start = None

for i, line in enumerate(lines):
    if '// 🔽 MOVED LOGIC START 🔽' in line:
        moved_logic_start = i
    if '// --- 2. Derived State using Memos (Always called) ---' in line:
        derived_start = i
    if '  const isDataLoading = loadingMember || (!!member && (loadingFinance || loadingAccount));' in line and moved_logic_start is None:
        # Sometimes this causes duplicate, so if we find it twice, let's remove the first one.
        pass

if derived_start is not None and moved_logic_start is not None:
    new_lines = lines[:derived_start] + lines[moved_logic_start:]
    for i, line in enumerate(new_lines):
        if 'const totalLoansCount =' in line:
            new_lines.insert(i, "  const empruntEnCours = financeData?.emprunt?.a_emprunt_en_cours || ((memberAccount as any)?.borrowAmount > 0) || ((member as any)?.borrowAmount > 0);")
            new_lines.insert(i+1, "  const montantEmprunt = financeData?.emprunt?.montant_restant_a_rembourser ?? (memberAccount as any)?.borrowAmount ?? (member as any)?.borrowAmount ?? 0;")
            break
            
    with open('src/screens/member/MemberDashboardScreen.tsx', 'w') as f:
        f.write('\n'.join(new_lines))
        print("Fixed duplicates!")
else:
    print(f"Could not find markers! derived_start={derived_start}, moved_logic_start={moved_logic_start}")
