const fs = require('fs');

let content = fs.readFileSync('src/screens/admin/SettingsScreen.tsx', 'utf8');

const regex = /\{\/\* Bouton pour activer\/désactiver une session \*\/\}.*?\{\/\* Bouton pour l'ouverture et la fermeture de l'exercice \*\/\}.*?<\/Text>\s*<\/View>\s*<\/View>\s*<Ionicons name="chevron-forward" size=\{20\} color=\{COLORS\.textSecondary\} \/>\s*<\/TouchableOpacity>/s;

const newButtons = `{/* Bouton pour activer/désactiver une session */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => setStatusModalConfig({ visible: true, type: "session" })}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="time-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Activer / Désactiver session</Text>
                <Text style={styles.settingDescription}>
                (Fermeture automatique après 24h)
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Bouton pour ouvrir/fermer un exercice */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => setStatusModalConfig({ visible: true, type: "exercise" })}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="folder-open-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Ouverture / Fermeture exercice</Text>
                <Text style={styles.settingDescription}>
                  Gérer l'état de l'exercice
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>`;

content = content.replace(regex, newButtons);
fs.writeFileSync('src/screens/admin/SettingsScreen.tsx', content);
