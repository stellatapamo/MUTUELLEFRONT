const fs = require('fs');

// Patch StatusChangeModal.tsx
let modalContent = fs.readFileSync('src/components/StatusChangeModal.tsx', 'utf8');
modalContent = modalContent.replace(
  /onUpdateStatus: \(id: string, newStatus: string\) => void;/,
  'onUpdateStatus: (item: any, newStatus: string) => void;'
);
modalContent = modalContent.replace(
  /onUpdateStatus\(selectedItem\.id\.toString\(\), status\);/,
  'onUpdateStatus(selectedItem, status);'
);
fs.writeFileSync('src/components/StatusChangeModal.tsx', modalContent);

// Patch SettingsScreen.tsx
let settingsContent = fs.readFileSync('src/screens/admin/SettingsScreen.tsx', 'utf8');
settingsContent = settingsContent.replace(
  /const handleUpdateItemStatus = async \(id: string, newStatus: string\) => \{[\s\S]*?try \{[\s\S]*?if \(statusModalConfig\.type === "exercise"\) \{[\s\S]*?await updateExerciseMutation\.mutateAsync\(\{ id, updates: \{ status: newStatus, statut: newStatus as any \} \}\);[\s\S]*?\} else \{[\s\S]*?await updateSessionMutation\.mutateAsync\(\{ id, updates: \{ status: newStatus, statut: newStatus as any, inProgress: newStatus === "IN_PROGRESS" \} \}\);[\s\S]*?\}/,
  `const handleUpdateItemStatus = async (item: any, newStatus: string) => {
    const id = item.id.toString();
    try {
      if (statusModalConfig.type === "exercise") {
        await updateExerciseMutation.mutateAsync({ id, updates: { ...item, status: newStatus, statut: newStatus as any } });
      } else {
        await updateSessionMutation.mutateAsync({ id, updates: { ...item, status: newStatus, statut: newStatus as any, inProgress: newStatus === "EN_COURS" } });
      }`
);
fs.writeFileSync('src/screens/admin/SettingsScreen.tsx', settingsContent);
