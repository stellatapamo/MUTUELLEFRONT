const fs = require('fs');
let modalContent = fs.readFileSync('src/components/StatusChangeModal.tsx', 'utf8');

modalContent = modalContent.replace(
  /const isOpened = item\.status === 'EN_COURS' \|\| item\.statut === 'EN_COURS' \|\| item\.is_en_cours \|\| item\.inProgress;/g,
  "const isOpened = item.status === 'EN_COURS' || item.status === 'IN_PROGRESS' || item.statut === 'EN_COURS' || item.statut === 'IN_PROGRESS' || item.is_en_cours || item.inProgress;"
);

modalContent = modalContent.replace(
  /const isOpened = selectedItem\.status === 'EN_COURS' \|\| selectedItem\.statut === 'EN_COURS' \|\| selectedItem\.is_en_cours \|\| selectedItem\.inProgress;/g,
  "const isOpened = selectedItem.status === 'EN_COURS' || selectedItem.status === 'IN_PROGRESS' || selectedItem.statut === 'EN_COURS' || selectedItem.statut === 'IN_PROGRESS' || selectedItem.is_en_cours || selectedItem.inProgress;"
);

// We will make sure the handleStatusChange calls send IN_PROGRESS instead of EN_COURS for better compatibility just in case, but actually let's just leave it since the backend might be updating but returning IN_PROGRESS. We'll update BOTH.
modalContent = modalContent.replace(
  /handleStatusChange\('EN_COURS'\)/g,
  "handleStatusChange('IN_PROGRESS')" // Roll back to IN_PROGRESS just in case
);

modalContent = modalContent.replace(
  /handleStatusChange\('TERMINEE'\)/g,
  "handleStatusChange('CLOSED')" // Roll back to CLOSED just in case
);

fs.writeFileSync('src/components/StatusChangeModal.tsx', modalContent);

let settingsContent = fs.readFileSync('src/screens/admin/SettingsScreen.tsx', 'utf8');
settingsContent = settingsContent.replace(
  /inProgress: newStatus === "EN_COURS"/g,
  'inProgress: newStatus === "IN_PROGRESS" || newStatus === "EN_COURS"'
);

fs.writeFileSync('src/screens/admin/SettingsScreen.tsx', settingsContent);
