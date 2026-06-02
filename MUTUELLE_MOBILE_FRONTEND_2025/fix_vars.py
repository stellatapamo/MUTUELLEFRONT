with open("src/screens/member/MemberDashboardScreen.tsx", "r") as f:
    text = f.read()

text = text.replace("safeFinanceData", "financeData")
text = text.replace("safeMember", "member")
text = text.replace("safeAccount", "backupAccount")

# Add missing handlers if missing
if "const handleProfilePress" not in text:
    target = "  const isDataLoading = loadingMember || (!!member && (loadingFinance || loadingAccount));"
    replacement = target + "\n  const handleProfilePress = () => navigation.navigate('Profile' as never);\n  const handleNotificationsPress = () => navigation.navigate('Notifications' as never);\n  const handleHistoryPress = () => navigation.navigate('Historique' as never);"
    text = text.replace(target, replacement)

# Check isDataLoading
if "const isDataLoading" not in text:
    target = "  // 🔽 MOVED LOGIC START 🔽"
    text = text.replace(target, "  const isDataLoading = loadingMember || (!!member && (loadingFinance || loadingAccount));\n" + target)

with open("src/screens/member/MemberDashboardScreen.tsx", "w") as f:
    f.write(text)
