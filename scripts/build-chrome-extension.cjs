const fs = require('node:fs');
const path = require('node:path');
const sharp = require('../backend/node_modules/sharp');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
// Reuse the Android launcher artwork so desktop and mobile share an identity.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><rect width="108" height="108" rx="25" fill="#C62828"/><path fill="white" d="M54,25C36.9,25 23,37.2 23,52.3c0,8.1 4.1,15.3 10.6,20.1L30.2,83l12.4,-5.5c3.6,1 7.5,1.5 11.4,1.5c17.1,0 31,-12.2 31,-27.3S71.1,25 54,25z"/><path fill="#C62828" d="M54,64l-2.4,-2.2C44.2,54.7 39.1,50.1 39.1,44.4c0,-4.6 3.6,-8.1 8.1,-8.1c2.5,0 5,1.2 6.6,3.1l1.2,1.5l1.2,-1.5c1.6,-1.9 4.1,-3.1 6.6,-3.1c4.5,0 8.1,3.5 8.1,8.1c0,5.7 -5.1,10.3 -13,17.4L54,64z"/><circle cx="78" cy="28" r="6" fill="#FFC107"/></svg>`;
async function build(){
  for(const directory of ['web/icons','chrome-extension/icons']) {
    fs.mkdirSync(path.join(root,directory),{recursive:true});
    for(const size of [16,32,48,128]) await sharp(Buffer.from(svg)).resize(size,size).png().toFile(path.join(root,directory,`icon-${size}.png`));
  }
  const bundle=path.join(root,'.local-deploy','FriendWithPTIT-Chrome');
  fs.mkdirSync(bundle,{recursive:true});
  fs.cpSync(path.join(root,'chrome-extension'),bundle,{recursive:true,filter:source=>!source.endsWith('.test.cjs')});
  // Paths are passed as arguments, not interpolated into shell source.
  const command="param($Source,$Destination) $Items = @(Get-ChildItem -LiteralPath $Source | ForEach-Object FullName); Compress-Archive -LiteralPath $Items -DestinationPath $Destination -Force";
  const script=path.join(root,'.local-deploy','package-extension.ps1');
  fs.writeFileSync(script,command);
  const result=spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script,bundle,path.join(root,'.local-deploy','FriendWithPTIT-Chrome.zip')],{stdio:'inherit',windowsHide:true});
  if(result.error)throw result.error;
  if(result.status!==0)throw new Error('Extension archive failed');
  console.log('Built .local-deploy/FriendWithPTIT-Chrome.zip');
}
build().catch(error=>{console.error(error);process.exit(1);});
