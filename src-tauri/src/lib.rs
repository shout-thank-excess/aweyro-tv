use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};

const DISCOVERY_BATCH_SIZE: usize = 10;
const DAILY_NEW_VIDEO_LIMIT: usize = 50;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DiscoveryChannel {
    name: String,
    topic: String,
    #[serde(default)]
    topics: Vec<String>,
    #[serde(default = "default_batch_size")]
    limit: usize,
    #[serde(default)]
    new_videos_today: usize,
}

fn default_batch_size() -> usize {
    DISCOVERY_BATCH_SIZE
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiscoveredVideo {
    id: String,
    title: String,
    duration: Option<u64>,
    url: String,
    discovered_on: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiscoveryResponse {
    results: HashMap<String, Vec<DiscoveredVideo>>,
    errors: HashMap<String, String>,
}

#[tauri::command]
async fn discover_videos(
    today: String,
    channels: Vec<DiscoveryChannel>,
    preferred_language: String,
) -> Result<DiscoveryResponse, String> {
    if today.len() != 10
        || !today.bytes().enumerate().all(|(index, byte)| match index {
            4 | 7 => byte == b'-',
            _ => byte.is_ascii_digit(),
        })
    {
        return Err("Discovery date must use YYYY-MM-DD format.".into());
    }
    if channels.is_empty() || channels.len() > 50 {
        return Err("Discovery requires between 1 and 50 channels.".into());
    }
    if !valid_preferred_language(&preferred_language) {
        return Err("The preferred search language is invalid.".into());
    }

    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36")
        .timeout(std::time::Duration::from_secs(25))
        .build()
        .map_err(|error| format!("Could not start YouTube discovery: {error}"))?;

    let mut results = HashMap::new();
    let mut errors = HashMap::new();
    let mut names = HashSet::new();

    for channel in channels {
        let name = channel.name.trim();
        let topic = channel.topic.trim();
        if name.is_empty() || topic.is_empty() || !names.insert(name.to_lowercase()) {
            return Err("Channel names and discovery topics must be non-empty and unique.".into());
        }
        let topics = if channel.topics.is_empty() {
            vec![topic.to_string()]
        } else {
            channel.topics
        };
        if topics.len() > 5
            || topics.iter().any(|search_topic| {
                let search_topic = search_topic.trim();
                search_topic.is_empty() || search_topic.chars().count() > 160
            })
        {
            return Err("Each channel must include 1 to 5 non-empty search topics of at most 160 characters.".into());
        }
        let result_limit = effective_result_limit(channel.limit, channel.new_videos_today)?;
        if result_limit == 0 {
            results.insert(name.to_string(), Vec::new());
            continue;
        }
        let mut videos = Vec::new();
        let mut seen = HashSet::new();
        let mut last_error = None;
        for search_topic in topics {
            if videos.len() >= result_limit {
                break;
            }
            let query = build_search_query(search_topic.trim(), &preferred_language);
            let url = format!(
                "https://www.youtube.com/results?search_query={}",
                urlencoding(&query)
            );
            let search = async {
                let response = client
                    .get(url)
                    .send()
                    .await
                    .map_err(|error| error.to_string())?
                    .error_for_status()
                    .map_err(|error| error.to_string())?;
                let html = response.text().await.map_err(|error| error.to_string())?;
                parse_search_results(&html)
            }
            .await;

            match search {
                Ok(found) => {
                    for (id, title, duration) in found {
                        if seen.insert(id.clone()) {
                            videos.push(DiscoveredVideo {
                                url: format!("https://www.youtube.com/watch?v={id}"),
                                id,
                                title,
                                duration,
                                discovered_on: today.clone(),
                            });
                            if videos.len() >= result_limit {
                                break;
                            }
                        }
                    }
                }
                Err(error) => last_error = Some(error),
            }
        }
        results.insert(name.to_string(), videos);
        if let Some(error) = last_error.filter(|_| results[name].len() < result_limit) {
            errors.insert(
                name.to_string(),
                format!("{name} discovery failed: {error}"),
            );
        }
    }

    Ok(DiscoveryResponse { results, errors })
}

fn effective_result_limit(limit: usize, new_videos_today: usize) -> Result<usize, String> {
    if limit == 0 || limit > DISCOVERY_BATCH_SIZE || new_videos_today > DAILY_NEW_VIDEO_LIMIT {
        return Err("Discovery batch and daily counts are outside their allowed limits.".into());
    }
    Ok(limit.min(DAILY_NEW_VIDEO_LIMIT - new_videos_today))
}

fn valid_preferred_language(value: &str) -> bool {
    let value = value.trim();
    !value.is_empty() && value.chars().count() <= 80 && !value.chars().any(char::is_control)
}

fn build_search_query(topic: &str, preferred_language: &str) -> String {
    if preferred_language.is_empty() || preferred_language == "auto" {
        topic.trim().to_string()
    } else {
        let language = match preferred_language.to_lowercase().as_str() {
            "en" => "English",
            "es" => "Spanish",
            "hi" => "Hindi",
            "fr" => "French",
            "ar" => "Arabic",
            "pt" => "Portuguese",
            "ru" => "Russian",
            "ja" => "Japanese",
            "ko" => "Korean",
            "zh" => "Chinese",
            "de" => "German",
            "bn" => "Bengali",
            "ur" => "Urdu",
            "ta" => "Tamil",
            "te" => "Telugu",
            "it" => "Italian",
            "tr" => "Turkish",
            "id" => "Indonesian",
            "th" => "Thai",
            _ => preferred_language.trim(),
        };
        format!("{} in {}", topic.trim(), language)
    }
}

fn urlencoding(value: &str) -> String {
    let mut encoded = String::new();
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'~') {
            encoded.push(byte as char);
        } else {
            encoded.push_str(&format!("%{byte:02X}"));
        }
    }
    encoded
}

fn parse_search_results(html: &str) -> Result<Vec<(String, String, Option<u64>)>, String> {
    let marker = "var ytInitialData = ";
    let start = html
        .find(marker)
        .ok_or_else(|| "YouTube did not include search data in its response.".to_string())?
        + marker.len();
    let (payload, _) = decode_js_string(html, start)?;
    let data: Value = serde_json::from_str(&payload)
        .map_err(|error| format!("YouTube search data was invalid: {error}"))?;
    let mut videos = Vec::new();
    collect_videos(&data, &mut videos);
    Ok(videos)
}

fn decode_js_string(input: &str, start: usize) -> Result<(String, usize), String> {
    let mut chars = input[start..].char_indices().peekable();
    let quote = chars
        .next()
        .map(|(_, ch)| ch)
        .filter(|ch| *ch == '\'' || *ch == '"')
        .ok_or_else(|| "YouTube search data was not a string.".to_string())?;
    let mut decoded = String::new();

    while let Some((_, ch)) = chars.next() {
        if ch == quote {
            let consumed = chars
                .peek()
                .map_or(input.len() - start, |(index, _)| *index);
            return Ok((decoded, start + consumed));
        }
        if ch != '\\' {
            decoded.push(ch);
            continue;
        }

        let escaped = chars
            .next()
            .map(|(_, ch)| ch)
            .ok_or_else(|| "YouTube search data ended unexpectedly.".to_string())?;
        match escaped {
            'x' => decoded.push(
                char::from_u32(read_js_codepoint(&mut chars, 2)?).ok_or_else(|| {
                    "YouTube search data contained an invalid escape.".to_string()
                })?,
            ),
            'u' => decoded.push(read_js_unicode_escape(&mut chars)?),
            '\\' => decoded.push('\\'),
            '\'' => decoded.push('\''),
            '"' => decoded.push('"'),
            '/' => decoded.push('/'),
            'n' => decoded.push('\n'),
            'r' => decoded.push('\r'),
            't' => decoded.push('\t'),
            'b' => decoded.push('\u{0008}'),
            'f' => decoded.push('\u{000c}'),
            '\n' => {}
            other => decoded.push(other),
        }
    }

    Err("YouTube search data was not terminated.".into())
}

fn read_js_codepoint(
    chars: &mut std::iter::Peekable<std::str::CharIndices<'_>>,
    digits: usize,
) -> Result<u32, String> {
    let mut value = 0u32;
    for _ in 0..digits {
        let digit = chars
            .next()
            .and_then(|(_, ch)| ch.to_digit(16))
            .ok_or_else(|| "YouTube search data contained an invalid escape.".to_string())?;
        value = value * 16 + digit;
    }
    Ok(value)
}

fn read_js_unicode_escape(
    chars: &mut std::iter::Peekable<std::str::CharIndices<'_>>,
) -> Result<char, String> {
    let first = read_js_codepoint(chars, 4)?;
    let codepoint = if (0xD800..=0xDBFF).contains(&first) {
        if chars.next().map(|(_, ch)| ch) != Some('\\')
            || chars.next().map(|(_, ch)| ch) != Some('u')
        {
            return Err("YouTube search data contained an incomplete Unicode escape.".into());
        }
        let second = read_js_codepoint(chars, 4)?;
        if !(0xDC00..=0xDFFF).contains(&second) {
            return Err("YouTube search data contained an invalid Unicode escape.".into());
        }
        0x10000 + ((first - 0xD800) << 10) + (second - 0xDC00)
    } else {
        first
    };
    char::from_u32(codepoint)
        .ok_or_else(|| "YouTube search data contained an invalid Unicode escape.".to_string())
}

fn collect_videos(value: &Value, videos: &mut Vec<(String, String, Option<u64>)>) {
    match value {
        Value::Object(object) => {
            for (key, child) in object {
                if matches!(
                    key.as_str(),
                    "videoRenderer"
                        | "videoWithContextRenderer"
                        | "compactVideoRenderer"
                        | "gridVideoRenderer"
                ) {
                    if let Some(video) = parse_video_renderer(child) {
                        videos.push(video);
                    }
                }
                collect_videos(child, videos);
            }
        }
        Value::Array(items) => {
            for item in items {
                collect_videos(item, videos);
            }
        }
        _ => {}
    }
}

fn parse_video_renderer(value: &Value) -> Option<(String, String, Option<u64>)> {
    let id = value.get("videoId")?.as_str()?.to_string();
    if !valid_video_id(&id) {
        return None;
    }

    let title = value
        .get("title")
        .or_else(|| value.get("headline"))
        .and_then(title_text)
        .or_else(|| {
            value
                .get("accessibility")
                .and_then(|accessibility| accessibility.get("accessibilityData"))
                .and_then(|data| data.get("label"))
                .and_then(Value::as_str)
                .map(str::to_string)
        })
        .unwrap_or_else(|| "YouTube video".to_string());
    let duration = value
        .get("lengthText")
        .and_then(|length| length.get("simpleText"))
        .and_then(Value::as_str)
        .and_then(parse_duration);

    Some((id, title, duration))
}

fn valid_video_id(id: &str) -> bool {
    id.len() == 11
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'_' || byte == b'-')
}

fn title_text(value: &Value) -> Option<String> {
    value
        .get("simpleText")
        .and_then(Value::as_str)
        .map(str::to_string)
        .or_else(|| {
            value
                .get("runs")?
                .as_array()?
                .iter()
                .filter_map(|run| run.get("text").and_then(Value::as_str))
                .next()
                .map(str::to_string)
        })
}

fn parse_duration(value: &str) -> Option<u64> {
    value.split(':').try_fold(0u64, |total, component| {
        component
            .parse::<u64>()
            .ok()
            .map(|number| total * 60 + number)
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "android")]
    let builder = tauri::Builder::default().invoke_system(
        r#"(function () {
  var invokeKey = __INVOKE_KEY__;
  Object.defineProperty(window.__TAURI_INTERNALS__, "postMessage", {
    value: function (message) {
      var ipcMessage = {};
      Object.keys(message).forEach(function (key) {
        ipcMessage[key] = message[key];
      });
      ipcMessage.__TAURI_INVOKE_KEY__ = invokeKey;
      window.ipc.postMessage(JSON.stringify(ipcMessage));
    }
  });
})();"#,
    );
    #[cfg(not(target_os = "android"))]
    let builder = tauri::Builder::default();

    builder
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![discover_videos])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_youtube_js_string_and_extracts_video() {
        let html = r#"var ytInitialData = '\x7b\x22videoRenderer\x22:\x7b\x22videoId\x22:\x22abcdefghijk\x22,\x22title\x22:\x7b\x22runs\x22:\x5b\x7b\x22text\x22:\x22A test \u0026 \ud83d\ude00\x22\x7d\x5d\x7d,\x22lengthText\x22:\x7b\x22simpleText\x22:\x223:04\x22\x7d\x7d\x7d';"#;
        let found = parse_search_results(html).unwrap();
        assert_eq!(
            found,
            vec![("abcdefghijk".into(), "A test & 😀".into(), Some(184))]
        );
    }

    #[test]
    fn reads_title_and_id_from_current_context_renderer() {
        let html = r#"var ytInitialData = '\x7b\x22videoWithContextRenderer\x22:\x7b\x22videoId\x22:\x22abcdefghijk\x22,\x22headline\x22:\x7b\x22runs\x22:\x5b\x7b\x22text\x22:\x22Context title\x22\x7d\x5d\x7d\x7d\x7d';"#;
        let found = parse_search_results(html).unwrap();
        assert_eq!(found[0].0, "abcdefghijk");
        assert_eq!(found[0].1, "Context title");
    }

    #[test]
    fn rejects_non_video_ids() {
        let value = serde_json::json!({"videoId":"too-short","title":{"simpleText":"Invalid"}});
        assert!(parse_video_renderer(&value).is_none());
    }

    #[tokio::test]
    #[ignore = "requires live YouTube access"]
    async fn live_discovery_returns_search_results() {
        let channels = vec![
            DiscoveryChannel {
                name: "Movies".into(),
                topic: "full movies".into(),
                topics: Vec::new(),
                limit: 10,
                new_videos_today: 0,
            },
            DiscoveryChannel {
                name: "Documentaries".into(),
                topic: "science documentary".into(),
                topics: Vec::new(),
                limit: 10,
                new_videos_today: 0,
            },
            DiscoveryChannel {
                name: "Technology".into(),
                topic: "technology".into(),
                topics: Vec::new(),
                limit: 10,
                new_videos_today: 0,
            },
            DiscoveryChannel {
                name: "Music".into(),
                topic: "music".into(),
                topics: Vec::new(),
                limit: 10,
                new_videos_today: 0,
            },
            DiscoveryChannel {
                name: "Education".into(),
                topic: "education".into(),
                topics: Vec::new(),
                limit: 10,
                new_videos_today: 0,
            },
        ];
        let results = discover_videos("2026-11-29".into(), channels, "auto".into())
            .await
            .unwrap();
        assert_eq!(results.results.len(), 5);
        assert!(
            results.errors.is_empty(),
            "native discovery errors: {:?}",
            results.errors
        );
        assert!(results.results.values().map(Vec::len).sum::<usize>() > 0);
    }

    #[test]
    fn preferred_language_guides_search_without_claiming_audio_language() {
        assert_eq!(
            build_search_query("science videos", "hi"),
            "science videos in Hindi"
        );
        assert_eq!(
            build_search_query("science videos", "auto"),
            "science videos"
        );
        assert_eq!(build_search_query("films", "Kurdish"), "films in Kurdish");
    }

    #[test]
    fn preferred_language_accepts_language_names_but_rejects_controls_and_long_values() {
        assert!(valid_preferred_language("Kurdish"));
        assert!(valid_preferred_language("ckb"));
        assert!(!valid_preferred_language(&"a".repeat(81)));
        assert!(!valid_preferred_language("English\nmalicious"));
    }

    #[test]
    fn discovery_batch_size_respects_the_daily_video_cap() {
        assert_eq!(effective_result_limit(10, 0).unwrap(), 10);
        assert_eq!(effective_result_limit(10, 47).unwrap(), 3);
        assert_eq!(effective_result_limit(10, 50).unwrap(), 0);
        assert!(effective_result_limit(11, 0).is_err());
    }
}
