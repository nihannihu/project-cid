use axum::{
    extract::Json,
    routing::{get, post},
    Router,
};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::net::SocketAddr;
use tower_http::cors::CorsLayer;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChargeSheetRequest {
    count1_accused: String,
    count1_method: String,
    count1_time: String,
    count1_motive: String,
    count1_exhibits: Vec<String>,
    count2_accused: String,
    count2_action: String,
    count2_exhibits: Vec<String>,
    count3_accused: String,
    count3_action: String,
    count3_exhibits: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct VerificationResponse {
    ok: bool,
    code: String,
    title: String,
    reason: String,
    credibility_penalty: u8,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SeedRequest {
    squad_id: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SeedResponse {
    case_id: String,
    squad_id: String,
    notch_frequency_hz: u32,
    fastag_second_offset: u32,
}

async fn health() -> &'static str {
    "PROJECT CID SERVER OK"
}

async fn verify_chargesheet(Json(req): Json<ChargeSheetRequest>) -> Json<VerificationResponse> {
    if req.count1_accused == "suresh" {
        return Json(VerificationResponse {
            ok: false,
            code: "MAGISTRATE_REJECTION".into(),
            title: "MAGISTRATE REJECTION MEMO — PUNE JMFC-04".into(),
            reason: "Cognizance refused against Suresh Pawar: Pantry CCTV (E-23) and Cabin C depositions establish he served dinner at 21:42 IST.".into(),
            credibility_penalty: 15,
        });
    }
    if req.count1_accused == "rohan" {
        return Json(VerificationResponse {
            ok: false,
            code: "MAGISTRATE_REJECTION".into(),
            title: "MAGISTRATE REJECTION MEMO — PUNE JMFC-04".into(),
            reason: "Cognizance refused against Rohan Sawant: Pantry slip (E-05) and double-punched TTE sheet (E-04) confirm Coupé G alibi.".into(),
            credibility_penalty: 15,
        });
    }

    let valid_murder: HashSet<&str> = ["E-07", "E-09", "E-11", "E-12", "E-15", "E-27", "E-28", "INF-02", "INT-03"].into();
    let valid_cons: HashSet<&str> = ["E-05B", "E-06", "E-08", "E-10", "E-27", "INF-01", "INT-02"].into();
    let valid_theft: HashSet<&str> = ["E-10", "E-13", "E-18", "E-19", "E-23", "E-24", "E-25", "E-26", "INT-01"].into();

    let m_count = req.count1_exhibits.iter().filter(|e| valid_murder.contains(e.as_str())).count();
    let c_count = req.count2_exhibits.iter().filter(|e| valid_cons.contains(e.as_str())).count();
    let t_count = req.count3_exhibits.iter().filter(|e| valid_theft.contains(e.as_str())).count();

    let count1_ok = req.count1_accused == "kavita"
        && req.count1_method == "water-carafe"
        && req.count1_time == "21:41-21:42"
        && req.count1_motive == "bhiwandi-2004-brother"
        && m_count >= 2;
    let count2_ok = req.count2_accused == "devendra" && req.count2_action == "tkey-watch-stage" && c_count >= 2;
    let count3_ok = req.count3_accused == "suresh" && req.count3_action == "culvert-drop-2158" && t_count >= 2;

    if count1_ok && count2_ok && count3_ok {
        return Json(VerificationResponse {
            ok: true,
            code: "COMMITTED".into(),
            title: "COMMITTED TO SESSIONS COURT NO. 4, PUNE".into(),
            reason: "All 3 BNS counts validated against Case 0418 Truth Graph.".into(),
            credibility_penalty: 0,
        });
    }

    Json(VerificationResponse {
        ok: false,
        code: "DEFICIENCY".into(),
        title: "PROSECUTION SCREENING DEFICIENCY".into(),
        reason: "Insufficient cross-modal exhibits or mismatched actor/timeline across Counts I-III.".into(),
        credibility_penalty: 10,
    })
}

async fn issue_seed(Json(req): Json<SeedRequest>) -> Json<SeedResponse> {
    let mut hash: u32 = 0x811c9dc5;
    for b in format!("CID-MH-2026-0418::{}", req.squad_id).bytes() {
        hash ^= b as u32;
        hash = hash.wrapping_mul(0x01000193);
    }
    Json(SeedResponse {
        case_id: "CID-MH-2026-0418".into(),
        squad_id: req.squad_id,
        notch_frequency_hz: 170 + ((hash >> 16) % 25),
        fastag_second_offset: (hash >> 8) % 55,
    })
}

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/health", get(health))
        .route("/api/v1/cases/0418/verify-chargesheet", post(verify_chargesheet))
        .route("/api/v1/cases/0418/seed", post(issue_seed))
        .layer(CorsLayer::permissive());

    let addr = SocketAddr::from(([0, 0, 0, 0], 8080));
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
