# APK Downloads Folder

This folder is used to store the Android APK file for download via the API.

## Setup Instructions

### Option 1: Local File Hosting (Recommended for Razorpay verification)

1. **Place your APK file here:**
   - Copy your APK file to this folder
   - Rename it to `padhaq.apk` (or configure a custom name in app settings)
   - Example: `public/downloads/padhaq.apk`

2. **Download URL:**
   - Your APK will be available at: `https://yourdomain.com/api/download/apk`
   - For local testing: `http://localhost:3000/api/download/apk`

3. **For Razorpay Submission:**
   - Submit this URL: `https://yourdomain.com/api/download/apk`
   - Razorpay will download and verify your app

### Option 2: External URL Hosting

If you prefer to host the APK on Google Drive, Firebase Storage, or another service:

1. Upload your APK to your preferred hosting service
2. Get the direct download URL
3. Configure it in the Admin Dashboard:
   - Go to: Admin → Configs → App Settings
   - Add field: `apk_download_url`
   - Set value to your external URL
   - Example: `https://drive.google.com/uc?export=download&id=YOUR_FILE_ID`

## API Endpoints

### Download APK
```
GET /api/download/apk
```
- Downloads the APK file
- Returns: APK file (application/vnd.android.package-archive)

### Get APK Information
```
GET /api/download/info
```
- Returns APK metadata (version, size, download URL)
- Returns: JSON with app information

## Configuration in App Settings

You can configure these fields in the `app_settings` config category:

```json
{
  "apk_file_name": "padhaq.apk",
  "apk_download_url": "https://external-url.com/padhaq.apk",
  "version_code": 1,
  "min_version_android": "1.0.0"
}
```

## File Size Recommendations

- Keep APK size under 50MB for faster downloads
- Compress and optimize your APK before uploading
- Consider using Android App Bundle (.aab) for Play Store

## Security Notes

- The download endpoint is public (no authentication required)
- This is necessary for payment gateway verification
- Only upload production-ready, signed APKs
- Never upload debug or unsigned APKs

## Testing

Test your download link:

```bash
# Test download
curl -I https://yourdomain.com/api/download/apk

# Get APK info
curl https://yourdomain.com/api/download/info
```

## Razorpay Submission

When submitting to Razorpay for payment gateway approval:

1. **App Download URL:** `https://yourdomain.com/api/download/apk`
2. **Package Name:** `com.padhaq.app` (or your actual package name)
3. **App Name:** PadhaQ
4. **Version:** Check via `/api/download/info` endpoint

## Troubleshooting

### APK Not Found Error
- Ensure APK file is in `public/downloads/` folder
- Check file name matches `apk_file_name` in config
- Verify file permissions

### Download Not Working
- Check if file exists: `ls public/downloads/`
- Test locally first: `http://localhost:3000/api/download/apk`
- Check server logs for errors

### Razorpay Can't Download
- Ensure your domain is accessible publicly (not localhost)
- Check if your server allows large file downloads
- Verify no authentication is blocking the endpoint
- Test with curl or wget from external server

## Support

For issues or questions, check the API logs or contact support.

