# Basic Positive UI Test Flow

```mermaid
flowchart TD
    A[npm run test:ui -- basic-positive.spec.ts] --> B[Authenticate user]
    B --> C[Create or reuse shared project and environment]
    C --> D[test.beforeAll]
    D --> E[readSharedProject]
    E --> F[Run three test cases]

    F --> G[test.beforeEach]
    G --> H[Seed project and environment in localStorage]
    H --> I[Open /applications]
    I --> J[Click New Application]
    J --> K[Open /create-application]
    K --> L[Upload test.zip]

    L --> M{Test case}

    M --> N[Default values]
    N --> O[Verify name, replicas = 1, instance type]
    O --> P[Enter port 3000]
    P --> Q[Click Next]

    M --> R[Edited application name]
    R --> S[Set name to user-service-prod]
    S --> T[Enter port 3000]
    T --> Q

    M --> U[Multiple replicas]
    U --> V[Set replicas to 3]
    V --> W[Enter port 3000]
    W --> Q

    Q --> X[Verify Environment Variables step]
    X --> Y[Cleanup shared project]
    Y --> Z[5 tests passed]
```

## Test Result

The command completed successfully with **5 tests passed**:

- Authentication setup
- Shared project and environment setup
- Default prefilled values
- Edited application name
- Multiple replicas
