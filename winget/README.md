# Publishing Sigilpad to winget

Once the package is in the winget catalogue, anyone can run `winget install smanindokhan.Sigilpad`.

## First submission, by hand

1. Make the GitHub repository public. winget's checks download the installer from the release URL, so a
   private release fails.
2. Make the GitHub release. The installer asset must be called `Sigilpad.exe` (`.\build.ps1` makes that name).
3. Write and check the manifests for that version:

   ```powershell
   .\winget\New-Manifest.ps1 -Version 0.2.3
   ```

   This hashes the release asset, writes three files into `winget\out\manifests\s\smanindokhan\Sigilpad\<version>\`
   and runs `winget validate` on them.
4. Submit them as a pull request to `microsoft/winget-pkgs`:

   ```powershell
   winget install wingetcreate
   wingetcreate submit --token <a GitHub token with public_repo> winget\out\manifests\s\smanindokhan\Sigilpad\0.2.3
   ```

   An automatic check runs on the pull request, then a moderator merges it. That usually takes a day or two.

## Later releases, automatic

After the first submission is merged, `.github/workflows/winget.yml` can open the pull request for every new release.

1. Create a classic personal access token with the `public_repo` scope.
2. In the repository settings, add it as the secret `WINGET_TOKEN`, and add the variable `WINGET_ENABLED` set to `true`.

Without those two, the workflow does nothing.

## Things to know

- Never replace the installer on a release after it has been submitted. The manifest holds its SHA256, so a
  changed file fails the install check. Make a new version instead.
- The installer is not code-signed. winget accepts unsigned installers, but the check may show a SmartScreen or
  Defender warning that a moderator has to look at. Signing the installer avoids that.
- The package identifier is `smanindokhan.Sigilpad`. It cannot be renamed once it is merged.
- The install is per user (`Scope: user`) and silent (`/S`), which is what Tauri's installer supports.
