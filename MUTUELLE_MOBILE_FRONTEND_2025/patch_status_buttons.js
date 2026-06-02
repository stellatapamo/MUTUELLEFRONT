const fs = require('fs');

let modalContent = fs.readFileSync('src/components/StatusChangeModal.tsx', 'utf8');

const regex = /<TouchableOpacity style=\{\[styles\.actionBtn, \{ backgroundColor: COLORS\.success, marginBottom: 10 \}\]\} onPress=\{\(\) => handleStatusChange\('EN_COURS'\)\}>[\s\S]*?<\/TouchableOpacity>\s*<TouchableOpacity style=\{\[styles\.actionBtn, \{ backgroundColor: COLORS\.error \}\]\} onPress=\{\(\) => handleStatusChange\('TERMINEE'\)\}>[\s\S]*?<\/TouchableOpacity>/;

const replacement = `
                       {(() => {
                         const isOpened = selectedItem.status === 'EN_COURS' || selectedItem.statut === 'EN_COURS' || selectedItem.is_en_cours || selectedItem.inProgress;
                         if (isOpened) {
                           return (
                             <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.error }]} onPress={() => handleStatusChange('TERMINEE')}>
                                <Text style={styles.actionBtnText}>{type === 'session' ? 'Fermer la session' : 'Fermer l\\'exercice'}</Text>
                             </TouchableOpacity>
                           );
                         } else {
                           return (
                             <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.success, marginBottom: 10 }]} onPress={() => handleStatusChange('EN_COURS')}>
                                <Text style={styles.actionBtnText}>{type === 'session' ? 'Ouvrir la session' : 'Ouvrir l\\'exercice'}</Text>
                             </TouchableOpacity>
                           );
                         }
                       })()}
`;

modalContent = modalContent.replace(regex, replacement);
fs.writeFileSync('src/components/StatusChangeModal.tsx', modalContent);
