# Setup Guide: Publishing ubuntu-cli to npm

This guide will walk you through setting up your package for npm publication with automated GitHub releases.

## Prerequisites

1. **npm account**: Sign up at [npmjs.com](https://www.npmjs.com/)
2. **GitHub account**: Sign up at [github.com](https://github.com/)
3. **Git installed**: Should already be installed on your system

## Step 1: Update Package Metadata

Before publishing, update the following in `package.json`:

```json
"author": "Your Name <your.email@example.com>",
"repository": {
  "type": "git",
  "url": "git+https://github.com/YOUR_USERNAME/ubuntu-cli.git"
},
```

Replace:
- `Your Name <your.email@example.com>` with your actual name and email
- `YOUR_USERNAME` with your GitHub username (appears in 3 places: repository, bugs, homepage)

Also update `LICENSE` file with your name and year.

## Step 2: Initialize Git Repository

```bash
cd /Users/yigitahmetsahin/Desktop/CustomerCredibilitySearch/templates/ubuntu-cli
git init
git add .
git commit -m "Initial commit: Ubuntu CLI tool"
```

## Step 3: Create GitHub Repository

1. Go to [github.com](https://github.com/) and log in
2. Click the "+" button in the top right and select "New repository"
3. Name it: `ubuntu-cli`
4. **DO NOT** initialize with README, .gitignore, or license (we already have these)
5. Click "Create repository"

## Step 4: Connect Local Repository to GitHub

After creating the repository, GitHub will show you commands. Use these:

```bash
git remote add origin https://github.com/YOUR_USERNAME/ubuntu-cli.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

## Step 5: Set Up npm Access Token

1. Log in to [npmjs.com](https://www.npmjs.com/)
2. Click your profile icon → "Access Tokens"
3. Click "Generate New Token" → "Classic Token"
4. Name it: `ubuntu-cli-github-actions`
5. Select type: **"Automation"** (this allows CI/CD to publish)
6. Click "Generate Token"
7. **Copy the token immediately** (you won't see it again!)

## Step 6: Add npm Token to GitHub Secrets

1. Go to your GitHub repository: `https://github.com/YOUR_USERNAME/ubuntu-cli`
2. Click "Settings" (repository settings, not your account)
3. In the left sidebar, click "Secrets and variables" → "Actions"
4. Click "New repository secret"
5. Name: `NPM_TOKEN`
6. Value: Paste the npm token you copied in Step 5
7. Click "Add secret"

## Step 7: Test Your Setup Locally

Before publishing, test that everything builds correctly:

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build the project
npm run build

# Test the CLI locally
sudo node dist/main --help
```

## Step 8: Publish Your First Version to npm

### Option A: Manual First Publish (Recommended)

For the first publish, do it manually to ensure everything works:

```bash
# Make sure you're logged in to npm
npm login

# Build and publish
npm run build
npm publish --access public
```

After this, subsequent releases will be automated via GitHub Actions.

### Option B: Create a GitHub Release (Automated)

If you prefer to use automated publishing from the start:

1. Go to your GitHub repository
2. Click "Releases" in the right sidebar
3. Click "Create a new release"
4. Click "Choose a tag" and type: `v0.0.1` (then click "Create new tag")
5. Release title: `v0.0.1 - Initial Release`
6. Description: Describe your initial release
7. Click "Publish release"

GitHub Actions will automatically:
- Run tests
- Build the package
- Publish to npm

## Step 9: Update Version for Future Releases

When you want to publish a new version:

1. Update the version in `package.json`:
   ```bash
   npm version patch  # for bug fixes (0.0.1 → 0.0.2)
   npm version minor  # for new features (0.0.1 → 0.1.0)
   npm version major  # for breaking changes (0.0.1 → 1.0.0)
   ```

2. Push the changes and tags:
   ```bash
   git push && git push --tags
   ```

3. Create a new release on GitHub with the new version tag
4. GitHub Actions will automatically publish to npm

## Step 10: Verify Installation

After publishing, test the global installation:

```bash
# Install globally
npm install -g ubuntu-cli

# Test the CLI
ucli --help

# Or use with npx (no installation needed)
npx ubuntu-cli --help
```

## Troubleshooting

### "Package name already taken" error
- The name `ubuntu-cli` might be taken on npm
- Change the `name` field in `package.json` to something unique like:
  - `@YOUR_USERNAME/ubuntu-cli`
  - `ubuntu-server-cli`
  - `ubuntu-hardening-cli`

### GitHub Actions failing
- Check that `NPM_TOKEN` secret is set correctly
- Ensure your npm token has "Automation" permissions
- Check the Actions tab on GitHub for detailed error logs

### Permission errors when testing locally
- Make sure to use `sudo` when running commands that need root access
- Example: `sudo ucli initial-setup`

## Next Steps

1. ✅ Update package.json with your information
2. ✅ Update LICENSE with your name
3. ✅ Initialize git and commit your code
4. ✅ Create GitHub repository and push code
5. ✅ Set up npm access token
6. ✅ Add NPM_TOKEN to GitHub secrets
7. ✅ Publish your first version
8. ✅ Test installation
9. 🎉 Share your package with the world!

## Additional Resources

- [npm Publishing Documentation](https://docs.npmjs.com/cli/v9/commands/npm-publish)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Semantic Versioning](https://semver.org/)
- [npm Package Naming Guidelines](https://docs.npmjs.com/cli/v9/configuring-npm/package-json#name)

## Support

If you encounter any issues, feel free to:
- Check the GitHub Actions logs for automated publishing issues
- Review npm documentation
- Open an issue on your GitHub repository

Good luck with your package! 🚀

