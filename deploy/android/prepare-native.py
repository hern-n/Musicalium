from pathlib import Path
import shutil
import xml.etree.ElementTree as ET
root = Path(__file__).resolve().parents[2]
app = root / 'src-tauri/gen/android/app/src/main'
java = app / 'java/es/hernn/musicalium'
java.mkdir(parents=True, exist_ok=True)
shutil.copyfile(root/'deploy/android/native/UpdatePlugin.kt', java/'UpdatePlugin.kt')
icons = root/'src-tauri/icons/android'
if icons.is_dir():
    shutil.copytree(icons, app/'res', dirs_exist_ok=True)
ns = 'http://schemas.android.com/apk/res/android'
ET.register_namespace('android', ns)
attr = lambda name: '{'+ns+'}'+name
manifest = app/'AndroidManifest.xml'
tree = ET.parse(manifest)
doc = tree.getroot()
for name in ['android.permission.INTERNET', 'android.permission.REQUEST_INSTALL_PACKAGES']:
    if not any(el.get(attr('name')) == name for el in doc.findall('uses-permission')):
        ET.SubElement(doc, 'uses-permission', {attr('name'): name})
application = doc.find('application')
assert application is not None
shutil.copyfile(root/'deploy/android/native/PdfPlugin.kt', java/'PdfPlugin.kt')
authority = '${applicationId}.shared-pdfs'
if not any(el.get(attr('authorities')) == authority for el in application.findall('provider')):
    provider = ET.SubElement(application, 'provider', {
        attr('name'): 'es.hernn.musicalium.SharedPdfProvider',
        attr('authorities'): authority,
        attr('exported'): 'false',
        attr('grantUriPermissions'): 'true',
    })
    ET.SubElement(provider, 'meta-data', {
        attr('name'): 'android.support.FILE_PROVIDER_PATHS',
        attr('resource'): '@xml/shared_pdf_paths',
    })
paths = app / 'res/xml/shared_pdf_paths.xml'
paths.parent.mkdir(parents=True, exist_ok=True)
paths.write_text('<paths><cache-path name="pdfs" path="shared-pdfs/" /></paths>\n')
activity = application.find('activity')
assert activity is not None
view = ET.SubElement(activity, 'intent-filter')
ET.SubElement(view, 'action', {attr('name'): 'android.intent.action.VIEW'})
ET.SubElement(view, 'category', {attr('name'): 'android.intent.category.DEFAULT'})
ET.SubElement(view, 'data', {attr('scheme'): 'content', attr('mimeType'): 'application/pdf'})
tree.write(manifest, encoding='utf-8', xml_declaration=True)
main_activity = java / 'MainActivity.kt'
source = main_activity.read_text()
start = source.index('{', source.index('class MainActivity'))
main_activity.write_text(source[:start+1] + """
  override fun onNewIntent(intent: android.content.Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }
""" + source[start+1:])
