const fs = require('fs');
let content = fs.readFileSync('src/components/StatusChangeModal.tsx', 'utf8');

content = content.replace(
  /<Text style=\{styles\.selectedText\}>\{selectedItem\.name \|\| selectedItem\.nom\}<\/Text>/,
  '<Text style={styles.selectedText}>{selectedItem.name || selectedItem.nom}</Text>\n                 <Text style={{ textAlign: "center", color: "red", fontSize: 10, marginVertical: 5 }}>DEBUG: status={selectedItem.status} | statut={selectedItem.statut} | inProgress={String(selectedItem.inProgress)}</Text>'
);

fs.writeFileSync('src/components/StatusChangeModal.tsx', content);
