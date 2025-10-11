# Implementation Plan

- [x] 1. Create backup and prepare for refactoring
  - Create a new git branch for safety: `git checkout -b backend-cleanup`
  - Document current working state
  - Test that current backend is working before changes
  - Note all current file locations
  - _Requirements: 3.1, 3.2_

- [x] 2. Archive TypeScript backend
  - Create `packages/backend/legacy/` directory
  - Move `packages/backend/src/` to `packages/backend/legacy/src/`
  - Move `packages/backend/dist/` to `packages/backend/legacy/dist/`
  - Move `packages/backend/package.json` to `packages/backend/legacy/package.json`
  - Move `packages/backend/tsconfig.json` to `packages/backend/legacy/tsconfig.json`
  - Create `packages/backend/legacy/README.md` explaining this is archived code
  - _Requirements: 1.1, 1.3_

- [x] 3. Flatten Python backend structure
  - Move `packages/backend/python/app/` to `packages/backend/app/`
  - Move `packages/backend/python/data/` to `packages/backend/data/`
  - Move `packages/backend/python/tests/` to `packages/backend/tests/`
  - Move `packages/backend/python/requirements.txt` to `packages/backend/requirements.txt`
  - Move `packages/backend/python/.env.example` to `packages/backend/.env.example`
  - Move `packages/backend/python/README.md` to `packages/backend/README.md`
  - Move `packages/backend/python/run.py` to `packages/backend/run.py`
  - Remove empty `packages/backend/python/` directory
  - _Requirements: 1.2, 5.1_

- [ ] 4. Update import paths and references
  - Check all Python imports for any path issues
  - Update any scripts that reference the old python/ directory
  - Update npm scripts in root package.json to use new paths
  - Test that backend still starts correctly
  - _Requirements: 2.1, 2.3_

- [ ] 5. Enhance .gitignore for backend
  - Create comprehensive .gitignore in packages/backend/
  - Add Python cache files (__pycache__, *.pyc)
  - Add environment files (.env, *.env)
  - Add database files (data/*.db, *.sqlite)
  - Add log files (*.log, logs/)
  - Add IDE files (.vscode/, .idea/)
  - Add legacy node_modules and dist
  - _Requirements: 3.1, 3.4_

- [ ] 6. Enhance configuration for production
  - Update app/config.py with production-ready settings
  - Add validation for required environment variables
  - Add is_production property
  - Add security settings (secret_key, allowed_hosts)
  - Add rate limiting configuration
  - Add logging configuration
  - _Requirements: 2.1, 2.2, 2.5_

- [ ] 7. Update .env.example with all settings
  - Add all configuration options
  - Add comments explaining each setting
  - Include security settings
  - Include logging settings
  - Include rate limiting settings
  - Mark sensitive values clearly
  - _Requirements: 2.2, 3.2, 4.2_

- [ ] 8. Update backend README documentation
  - Write clear setup instructions
  - Add API documentation links
  - Add project structure explanation
  - Add environment variables documentation
  - Add deployment section
  - Add troubleshooting section
  - Explain legacy directory
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 9. Add error handling middleware
  - Add HTTP exception handler to main.py
  - Add validation exception handler
  - Add generic exception handler for unexpected errors
  - Add proper error logging
  - Test error responses
  - _Requirements: 2.1, 2.4_

- [ ] 10. Review and remove sensitive data
  - Check all files for hardcoded credentials
  - Check all files for API keys
  - Check all files for personal information
  - Ensure .env is in .gitignore
  - Verify no database files will be committed
  - _Requirements: 3.2, 2.5_

- [ ] 11. Update root package.json scripts
  - Update backend:install script to use new path
  - Update backend:dev script to use new path
  - Update backend:start script to use new path
  - Test all npm scripts work correctly
  - _Requirements: 1.4, 5.2_

- [ ] 12. Test everything and prepare for git push
  - Start backend and verify it works
  - Test all API endpoints
  - Check that database connections work
  - Verify environment variables load correctly
  - Run git status to review all changes
  - Create meaningful commit message
  - Verify no sensitive data in staged files
  - _Requirements: 2.1, 2.3, 3.3, 3.5_
