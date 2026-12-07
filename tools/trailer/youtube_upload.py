"""Upload a Discovery Lab trailer to Diego's YouTube channel (More Human Ed).

Secrets live OUTSIDE the repo, in %APPDATA%\\discovery-lab\\:
  youtube_client_secret.json  (OAuth "Desktop app" client downloaded from Google Cloud)
  youtube_token.json          (created on first run after Diego signs in once)

usage:
  python youtube_upload.py <video.mp4> --title "..." --desc-file desc.txt [--tags a,b] [--lang en|es] [--privacy private|unlisted|public]
Prints the video URL.
  python youtube_upload.py --update <videoId> --desc-file desc.txt   (rewrite an existing video's description)
 Note: until Google audits the project, API uploads stay private; Diego switches them to Public in Studio.
"""
import argparse, os, sys, json
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"]
DIR = os.path.join(os.environ.get("APPDATA", os.path.expanduser("~")), "discovery-lab")
SECRET = os.path.join(DIR, "youtube_client_secret.json")
TOKEN = os.path.join(DIR, "youtube_token.json")

def service():
    creds = Credentials.from_authorized_user_file(TOKEN, SCOPES) if os.path.exists(TOKEN) else None
    if creds and creds.expired and creds.refresh_token:
        try: creds.refresh(Request())
        except Exception: creds = None
    if creds:
        granted = set(json.load(open(TOKEN, encoding="utf8")).get("scopes") or [])
        if not set(SCOPES) <= granted:
            creds = None   # new permission needed (e.g. editing descriptions): sign in again once
    if not creds or not creds.valid:
        if not os.path.exists(SECRET):
            sys.exit(f"Missing {SECRET}. Download the OAuth Desktop client JSON from Google Cloud and save it there.")
        creds = InstalledAppFlow.from_client_secrets_file(SECRET, SCOPES).run_local_server(port=0, prompt="consent")
        os.makedirs(DIR, exist_ok=True)
        open(TOKEN, "w").write(creds.to_json())
    return build("youtube", "v3", credentials=creds)

def main():
    a = argparse.ArgumentParser()
    a.add_argument("video", nargs="?"); a.add_argument("--title"); a.add_argument("--desc-file")
    a.add_argument("--tags", default=""); a.add_argument("--lang", default="en"); a.add_argument("--privacy", default="private")
    a.add_argument("--whoami", action="store_true"); a.add_argument("--update", help="video id: replace its description with --desc-file")
    o = a.parse_args()
    yt = service()
    if o.whoami:
        ch = yt.channels().list(part="snippet", mine=True).execute()
        print([c["snippet"]["title"] for c in ch.get("items", [])]); return
    if o.update:
        v = yt.videos().list(part="snippet", id=o.update).execute()["items"][0]
        sn = v["snippet"]; sn["description"] = open(o.desc_file, encoding="utf8").read()
        if o.title: sn["title"] = o.title[:100]
        yt.videos().update(part="snippet", body={"id": o.update, "snippet": sn}).execute()
        print(f"updated https://www.youtube.com/watch?v={o.update}"); return
    body = {
        "snippet": {"title": o.title[:100], "description": open(o.desc_file, encoding="utf8").read() if o.desc_file else "",
                    "tags": [t.strip() for t in o.tags.split(",") if t.strip()], "categoryId": "27",
                    "defaultLanguage": o.lang, "defaultAudioLanguage": o.lang},
        "status": {"privacyStatus": o.privacy, "selfDeclaredMadeForKids": False},
    }
    req = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(o.video, chunksize=-1, resumable=True))
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    print(f"https://www.youtube.com/watch?v={resp['id']}")

if __name__ == "__main__":
    main()
