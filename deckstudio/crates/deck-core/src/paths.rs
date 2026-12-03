//! Resolução de diretórios e arquivos privados cross-platform (Windows AppData vs. Linux XDG).

use std::path::{Path, PathBuf};

/// Diretório principal de configuração (`%APPDATA%\DeckStudio` no Windows; `$XDG_CONFIG_HOME/deckstudio` no Linux).
pub fn default_config_dir() -> PathBuf {
    #[cfg(windows)]
    {
        let appdata = std::env::var("APPDATA").unwrap_or_else(|_| ".".into());
        PathBuf::from(appdata).join("DeckStudio")
    }
    #[cfg(not(windows))]
    {
        if let Ok(xdg) = std::env::var("XDG_CONFIG_HOME") {
            let trimmed = xdg.trim();
            if !trimmed.is_empty() {
                return PathBuf::from(trimmed).join("deckstudio");
            }
        }
        if let Ok(home) = std::env::var("HOME") {
            let trimmed = home.trim();
            if !trimmed.is_empty() {
                return PathBuf::from(trimmed).join(".config").join("deckstudio");
            }
        }
        PathBuf::from(".").join("deckstudio")
    }
}

/// Caminho padrão do arquivo `config.json`.
pub fn default_config_path() -> PathBuf {
    default_config_dir().join("config.json")
}

/// Caminho padrão do token IPC (`ipc.token`).
pub fn default_ipc_token_path() -> PathBuf {
    default_config_dir().join("ipc.token")
}

/// Diretório para download/staging de atualizações.
pub fn default_updates_dir() -> PathBuf {
    #[cfg(windows)]
    {
        std::env::var("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|_| std::env::temp_dir())
            .join("DeckStudio")
            .join("updates")
    }
    #[cfg(not(windows))]
    {
        if let Ok(xdg) = std::env::var("XDG_CACHE_HOME") {
            let trimmed = xdg.trim();
            if !trimmed.is_empty() {
                return PathBuf::from(trimmed).join("deckstudio").join("updates");
            }
        }
        if let Ok(home) = std::env::var("HOME") {
            let trimmed = home.trim();
            if !trimmed.is_empty() {
                return PathBuf::from(trimmed)
                    .join(".cache")
                    .join("deckstudio")
                    .join("updates");
            }
        }
        std::env::temp_dir().join("deckstudio").join("updates")
    }
}

/// Diretório secundário de backups em Documentos do usuário.
pub fn default_documents_backup_dir() -> Option<PathBuf> {
    #[cfg(windows)]
    {
        std::env::var("USERPROFILE").ok().map(|p| {
            PathBuf::from(p)
                .join("Documents")
                .join("DeckStudio")
                .join("backups")
        })
    }
    #[cfg(not(windows))]
    {
        std::env::var("HOME").ok().map(|p| {
            PathBuf::from(p)
                .join("Documents")
                .join("DeckStudio")
                .join("backups")
        })
    }
}

/// Grava conteúdo em arquivo garantindo permissão `0o600` em sistemas Unix.
pub fn write_private_file(path: &Path, content: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Falha ao criar diretório '{}': {e}", parent.display()))?;
    }
    std::fs::write(path, content)
        .map_err(|e| format!("Falha ao gravar '{}': {e}", path.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_paths_end_with_expected_filenames() {
        assert_eq!(
            default_config_path().file_name().and_then(|s| s.to_str()),
            Some("config.json")
        );
        assert_eq!(
            default_ipc_token_path().file_name().and_then(|s| s.to_str()),
            Some("ipc.token")
        );
        assert_eq!(
            default_updates_dir().file_name().and_then(|s| s.to_str()),
            Some("updates")
        );
    }
}
