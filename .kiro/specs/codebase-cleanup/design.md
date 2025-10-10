# Design Document: Codebase Cleanup

## Overview

This design outlines a systematic approach to cleaning up the AI Assistant Desktop Application repository after the Next.js migration. The cleanup will remove duplicate files from the root directory while preserving the monorepo structure and all essential project files. The process is designed to be safe, verifiable, and reversible through git version control.

## Architecture

### File Classification System

The cleanup process uses a three-tier classification system:

1. **REMOVE** - Duplicate files that exist in packages/ directory
2. **KEEP** - Essential project files (documentation, workspace config, directories)
3. **REVIEW** - Files requiring manual verification before removal

### Cleanup Workflow

```mermaid
graph TD
    A[Start Cleanup] --> B[Scan Root Directory]
    B --> C[Classify Files]
    C --> D{File Category?}
    D -->|REMOVE| E[Verify Duplicate Exists]
    D -->|KEEP| F[Skip File]
    D -->|REVIEW| G[Flag for Manual Review]
    E --> H{Duplicate Confirmed?}
    H -->|Yes| I[Delete File]
    H -->|No| G
    I --> J[Log Removal]
    F --> K[Log Kept]
    G --> L[Log for Review]
    J --> M{More Files?}
    K --> M
    L --> M
    M -->|Yes| C
    M -->|No| N[Generate Report]
    N --> O[Verify Builds]
    O --> P[End Cleanup]
```

## Components and Interfaces

### 1. File Classifier

**Purpose:** Categorize files in the root directory based on their purpose and duplication status.

**Logic:**

```typescript
interface FileClassification {
  path: string;
  category: 'REMOVE' | 'KEEP' | 'REVIEW';
  reason: string;
  duplicateLocation?: string;
}

const classifyFile = (filename: string): FileClassification => {
  // KEEP: Essential project files
  if (isEssentialFile(filename)) {
    return { path: filename, category: 'KEEP', reason: 'Essential project file' };
  }
  
  // KEEP: Directories
  if (isDirectory(filename)) {
    return { path: filename, category: 'KEEP', reason: 'Directory structure' };
  }
  
  // REMOVE: Duplicate components
  if (isDuplicateComponent(filename)) {
    return {
      path: filename,
      category: 'REMOVE',
      reason: 'Duplicate component',
      duplicateLocation: `packages/frontend/components/${filename}`
    };
  }
  
  // REMOVE: Duplicate services
  if (isDuplicateService(filename)) {
    return {
      path: filename,
      category: 'REMOVE',
      reason: 'Duplicate service file',
      duplicateLocation: getDuplicateLocation(filename)
    };
  }
  
  // REMOVE: Research/temporary files
  if (isResearchFile(filename)) {
    return { path: filename, category: 'REMOVE', reason: 'Research/temporary file' };
  }
  
  // REVIEW: Unknown files
  return { path: filename, category: 'REVIEW', reason: 'Requires manual verification' };
};
```

### 2. File Categories

#### Files to KEEP

**Documentation:**
- README.md
- SECURITY.md
- TESTING.md
- MIGRATION_SUMMARY.md
- NEXT_STEPS.md

**Workspace Configuration:**
- package.json (root workspace config)
- package-lock.json
- .gitignore

**Directories:**
- packages/
- .kiro/
- .vscode/
- .git/
- node_modules/

**Architecture Assets:**
- system_architecture.mmd
- system_architecture.png

#### Files to REMOVE

**Duplicate Components (exist in packages/frontend/components/):**
- ApiKeyManager.jsx → packages/frontend/components/ApiKeyManager.tsx
- ChatInterface.jsx → packages/frontend/components/ChatInterface.tsx
- Header.jsx → packages/frontend/components/Header.tsx
- Layout.jsx → packages/frontend/components/Layout.tsx
- ServiceConnectors.jsx → packages/frontend/components/ServiceConnectors.tsx
- Sidebar.jsx → packages/frontend/components/Sidebar.tsx
- TaskManager.jsx → packages/frontend/components/TaskManager.tsx
- badge.jsx → (utility component, check if used)

**Duplicate Context Files (exist in packages/frontend/contexts/):**
- AppContext.jsx → packages/frontend/contexts/AppContext.tsx

**Duplicate Service Files:**
- electronService.js → packages/frontend/lib/electronService.ts
- BackendService.ts → packages/backend/src/index.ts (or similar)
- IPCManager.ts → packages/electron/ or packages/backend/

**Duplicate Configuration Files:**
- tsconfig.json → (each package has its own)
- App.css → packages/frontend/styles/globals.css

**Duplicate Electron Files:**
- main.js → packages/electron/main.js
- preload.js → packages/electron/preload.js
- ipc.ts → packages/electron/ipc.ts

**Duplicate Type/Utility Files:**
- types.ts → (check packages/frontend or packages/electron)
- constants.ts → (check packages/frontend/lib or similar)
- utils.ts → (check packages/frontend/lib or similar)

**Duplicate App Files:**
- App.jsx → packages/frontend/app/page.tsx
- index.ts → (check which package)
- index.html → (Next.js generates this)

**Research and Temporary Files:**
- AI Assistant Desktop Application.md
- AI Assistant Project Structure.md
- System Design Document: Desktop AI Assistant.md
- Research Findings: Electron Application Architecture and Security.md
- blog.logrocket.com_advanced-electron-js-architecture_.md
- electronjs.org_docs_latest_tutorial_security.md

### 3. Verification System

**Purpose:** Ensure duplicate files actually exist in packages/ before deletion.

**Process:**

1. For each file marked REMOVE, verify the duplicate exists
2. Compare file content or functionality (not just filename)
3. Check for any imports referencing the root file
4. Confirm no package references the root-level file

**Verification Checks:**

```typescript
interface VerificationResult {
  canDelete: boolean;
  duplicateExists: boolean;
  hasReferences: boolean;
  referenceLocations: string[];
}

const verifyDeletion = async (file: string): Promise<VerificationResult> => {
  const duplicateExists = await checkDuplicateExists(file);
  const references = await findReferences(file);
  
  return {
    canDelete: duplicateExists && references.length === 0,
    duplicateExists,
    hasReferences: references.length > 0,
    referenceLocations: references
  };
};
```

### 4. Cleanup Executor

**Purpose:** Safely delete verified files and generate reports.

**Features:**
- Dry-run mode to preview changes
- Detailed logging of all operations
- Rollback capability through git
- Summary report generation

## Data Models

### Cleanup Report

```typescript
interface CleanupReport {
  timestamp: Date;
  filesScanned: number;
  filesRemoved: string[];
  filesKept: string[];
  filesForReview: string[];
  spaceReclaimed: number; // in bytes
  verificationResults: {
    buildSuccess: boolean;
    packagesBuilt: string[];
    errors: string[];
  };
}
```

## Error Handling

### Error Scenarios

1. **File Not Found**
   - Skip and log warning
   - Continue with other files

2. **Permission Denied**
   - Log error with file path
   - Add to manual review list
   - Continue with other files

3. **Duplicate Not Found**
   - Do NOT delete original
   - Add to manual review list
   - Log warning

4. **Build Failure After Cleanup**
   - Report which package failed
   - Provide git command to revert
   - List recently deleted files that might be needed

### Recovery Strategy

All cleanup operations will be done in a single git commit, allowing easy rollback:

```bash
# If something goes wrong
git revert HEAD

# Or reset to before cleanup
git reset --hard HEAD~1
```

## Testing Strategy

### Pre-Cleanup Tests

1. Verify all packages build successfully
2. Document current directory structure
3. Create git checkpoint

### During Cleanup Tests

1. Verify each duplicate exists before deletion
2. Check for import references
3. Validate file classification logic

### Post-Cleanup Tests

1. **Build Verification:**
   ```bash
   npm run build:frontend
   npm run build:backend
   npm run build:electron
   npm run build
   ```

2. **Dependency Installation:**
   ```bash
   rm -rf node_modules
   npm install
   ```

3. **Development Mode:**
   ```bash
   npm run dev
   ```

4. **Structure Verification:**
   - Confirm packages/ directory intact
   - Confirm documentation files present
   - Confirm workspace config present

### Rollback Test

1. Perform cleanup
2. Test rollback command
3. Verify original state restored

## Implementation Phases

### Phase 1: Analysis and Classification
- Scan root directory
- Classify all files
- Generate initial report
- Review with user

### Phase 2: Verification
- Verify duplicates exist
- Check for references
- Identify any blockers
- Update classification if needed

### Phase 3: Execution
- Create git checkpoint
- Delete verified files
- Generate cleanup report
- Commit changes

### Phase 4: Validation
- Run build tests
- Verify functionality
- Document results
- Provide rollback instructions if needed

## Security Considerations

1. **No Data Loss:** All operations are git-tracked and reversible
2. **Verification Required:** No file deleted without duplicate confirmation
3. **Build Validation:** Ensure application still works after cleanup
4. **Backup Strategy:** Git history serves as backup

## Performance Considerations

- Cleanup should complete in under 1 minute
- File operations are I/O bound, not CPU intensive
- No impact on runtime performance (only affects repository size)

## Maintenance

After cleanup, the repository structure will be:

```
desktop-ai-app/
├── .git/
├── .gitignore
├── .kiro/
│   └── specs/
├── .vscode/
├── node_modules/
├── packages/
│   ├── backend/
│   ├── electron/
│   └── frontend/
├── package.json
├── package-lock.json
├── README.md
├── SECURITY.md
├── TESTING.md
├── MIGRATION_SUMMARY.md
├── NEXT_STEPS.md
├── system_architecture.mmd
└── system_architecture.png
```

This clean structure makes it clear where all code lives and maintains proper separation of concerns.
