"""CI te 'npx cap add android' er por chole."""
import pathlib, re, shutil

root = pathlib.Path(__file__).resolve().parent.parent
app = root / 'android' / 'app'

shutil.copy(root / 'native' / 'MainActivity.java', app / 'src/main/java/xyz/aone/pocketfy/MainActivity.java')
keystore = root / 'native' / 'pocketfy.keystore'
if keystore.exists():
    shutil.copy(keystore, app / 'pocketfy.keystore')

# Home screen widget (Kotlin)
java_dir = app / 'src/main/java/xyz/aone/pocketfy'
for f in (root / 'native' / 'widget').glob('*.kt'):
    shutil.copy(f, java_dir / f.name)
shutil.copytree(root / 'native' / 'res', app / 'src/main/res', dirs_exist_ok=True)

shutil.copytree(root / 'native' / 'fonts', app / 'src/main/assets/widgetfonts', dirs_exist_ok=True)

top = root / 'android' / 'build.gradle'
top_text = top.read_text()
marker = "classpath 'com.android.tools.build:gradle"
assert marker in top_text, 'Android gradle classpath not found'
top.write_text(top_text.replace(marker, "classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.20'\n        " + marker, 1))

manifest = app / 'src/main/AndroidManifest.xml'
text = manifest.read_text()
receivers = ''
for cls, label, info in [
    ('PocketfyWidget', 'Pocketfy Balance', 'pocketfy_widget_info'),
    ('PocketfyMiniWidget', 'Pocketfy Mini', 'pocketfy_widget_mini_info'),
]:
    receivers += f'''    <receiver android:name=".{cls}" android:label="{label}" android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/{info}" />
        </receiver>
    '''
text = text.replace('</application>', receivers + '</application>')
text = text.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>')
manifest.write_text(text)

# Fixed signing key: notun APK purono tar upor install hobe, data muchbe na
gradle = app / 'build.gradle'
gradle.write_text(gradle.read_text() + """
apply plugin: 'org.jetbrains.kotlin.android'

android.defaultConfig.versionName = "1.0.0"

kotlin {
    jvmToolchain(21)
}
android {
    signingConfigs {
        debug {
            if (file('pocketfy.keystore').exists()) {
                storeFile file('pocketfy.keystore')
                storePassword System.getenv('KEYSTORE_PASSWORD')
                keyAlias 'pocketfy'
                keyPassword System.getenv('KEYSTORE_PASSWORD')
            }
        }
    }
}
""")
