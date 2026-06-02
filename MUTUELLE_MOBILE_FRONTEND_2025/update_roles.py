import re

with open('src/screens/admin/AdminDashboardScreen.tsx', 'r') as f:
    content = f.read()

# 1. Inject role variables
role_logic = """  const adminProfile = appContext?.adminProfile;
  const adminRole = adminProfile?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  const isPresident = adminRole === 'PRESIDENT' || adminRole === 'SUPER_ADMIN';
  const isTresorier = adminRole === 'TRESORIER' || adminRole === 'SUPER_ADMIN';
  const isGenericAdmin = !isPresident && !isTresorier;
  const displayRoleText = isPresident ? "Président" : isTresorier ? "Trésorier" : "Administrateur";
  
  const userName = adminProfile
"""

content = content.replace("  const adminProfile = appContext?.adminProfile;\n  const userName = adminProfile", role_logic)

# Replace hardcoded "Administrateur" badge text
content = content.replace("<Text style={styles.roleBadgeText}>Administrateur</Text>", "<Text style={styles.roleBadgeText}>{displayRoleText}</Text>")

# 2. Hide "Créer" buttons for Exercice & Session if not President
content = content.replace(
    """                  <TouchableOpacity
                    style={styles.createButton}
                    onPress={() => setShowExercicesModal(true)}
                  >
                    <Text style={styles.createButtonText}>Créer</Text>
                  </TouchableOpacity>""",
    """                  {(isPresident || isGenericAdmin) && (
                    <TouchableOpacity
                      style={styles.createButton}
                      onPress={() => setShowExercicesModal(true)}
                    >
                      <Text style={styles.createButtonText}>Créer</Text>
                    </TouchableOpacity>
                  )}"""
)

content = content.replace(
    """                  <TouchableOpacity
                    style={styles.createButton}
                    onPress={() => setShowSessionModal(true)}
                  >
                    <Text style={styles.createButtonText}>Créer</Text>
                  </TouchableOpacity>""",
    """                  {(isPresident || isGenericAdmin) && (
                    <TouchableOpacity
                      style={styles.createButton}
                      onPress={() => setShowSessionModal(true)}
                    >
                      <Text style={styles.createButtonText}>Créer</Text>
                    </TouchableOpacity>
                  )}"""
)

# 3. Restrict "Gestion Mutuelle" modules to Tresorier
gestion_mutuelle = """        {/* Modules de gestion */}
        {(isTresorier || isGenericAdmin) && (
          <View style={styles.modulesContainer}>
            <Text style={styles.sectionTitle}>Gestion Mutuelle</Text>"""
content = content.replace("        {/* Modules de gestion */}\n        <View style={styles.modulesContainer}>\n          <Text style={styles.sectionTitle}>Gestion Mutuelle</Text>", gestion_mutuelle)

content = content.replace(
    """            ))}
          </View>
        </View>

        {/* Action Nouvelle Session & Exercice */}""",
    """            ))}
          </View>
        </View>
        )}

        {/* Action Nouvelle Session & Exercice */}"""
)

# 4. Restrict "Action Nouvelle Session & Exercice" cards
content = content.replace(
    """        {/* Action Nouvelle Session & Exercice */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.newActionCard}""",
    """        {/* Action Nouvelle Session & Exercice */}
        <View style={styles.actionContainer}>
          {(isPresident || isGenericAdmin) && (
            <>
              <TouchableOpacity
                style={styles.newActionCard}"""
)

content = content.replace(
    """              <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.newActionCard, { marginTop: SPACING.md }]}
            onPress={() => setShowExportModal(true)}""",
    """              <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
            </LinearGradient>
          </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={[styles.newActionCard, { marginTop: SPACING.md }]}
            onPress={() => setShowExportModal(true)}"""
)

with open('src/screens/admin/AdminDashboardScreen.tsx', 'w') as f:
    f.write(content)
