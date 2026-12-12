use std::{env, fs};

const KEY: &str = "VITE_CLERK_PUBLISHABLE_KEY";
const ENV_FILES: [&str; 2] = ["../.env.local", "../.env"];

fn main() {
    // The Clerk publishable key is public. Embed it at compile time from the env
    // file Vite reads (written by `clerk init` / `clerk env pull`), or from the
    // environment in CI. Only this key is read; other entries are ignored.
    for file in ENV_FILES {
        println!("cargo:rerun-if-changed={file}");
    }
    println!("cargo:rerun-if-env-changed={KEY}");

    let key = env::var(KEY)
        .ok()
        .or_else(|| ENV_FILES.iter().find_map(|file| read_key(file)))
        .filter(|key| !key.is_empty())
        .expect("VITE_CLERK_PUBLISHABLE_KEY is missing: run `bunx clerk@latest env pull` in apps/desktop");
    println!("cargo:rustc-env=CLERK_PUBLISHABLE_KEY={key}");

    tauri_build::build();
}

fn read_key(file: &str) -> Option<String> {
    fs::read_to_string(file).ok()?.lines().find_map(|line| {
        let value = line
            .trim()
            .strip_prefix(KEY)?
            .trim_start()
            .strip_prefix('=')?;
        Some(value.trim().trim_matches(['"', '\'']).to_owned())
    })
}
