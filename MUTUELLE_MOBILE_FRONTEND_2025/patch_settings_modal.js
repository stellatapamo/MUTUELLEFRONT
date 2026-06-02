const fs = require('fs');

let content = fs.readFileSync('src/screens/admin/SettingsScreen.tsx', 'utf8');

const regex = /(<SessionModal(?:\w|\W)*?\/>\s*<\/>)/;

const newString = `<SessionModal
        visible={sessionModalVisible}
        onClose={() => {
          setSessionModalVisible(false);
          setSelectedSession(null);
        }}
        onSubmit={handleSessionSubmit}
        loading={
          createSessionMutation.isPending || updateSessionMutation.isPending
        }
        initialData={selectedSession}
      />

      <StatusChangeModal
        visible={statusModalConfig.visible}
        type={statusModalConfig.type}
        items={statusModalConfig.type === 'exercise' ? (allExercices || []) : (allSessions || [])}
        onClose={() => setStatusModalConfig({ ...statusModalConfig, visible: false })}
        onUpdateStatus={handleUpdateItemStatus}
        isLoading={updateExerciseMutation.isPending || updateSessionMutation.isPending}
      />
    </>`;

content = content.replace(regex, newString);
fs.writeFileSync('src/screens/admin/SettingsScreen.tsx', content);
