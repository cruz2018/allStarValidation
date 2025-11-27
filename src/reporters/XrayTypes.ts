/**
 * Common fields used in XRay integration.
 */
export interface XrayCommonFields {
    project: {
        id: string;
        key: string;
    };
    summary: string;
    description: string;
    issuetype: {
        id: string;
    };
    labels: string[];
}

/**
 * Fields specific to Adeo XRay integration.
 */
interface AdeoXrayFields extends XrayCommonFields {
    customfield_10525: string[]; // Environments for Xray
    customfield_10527: string[]; // Jira Test Plan Key
    assignee: {
        name: string;
    };
}

/**
 * Fields specific to Lmes XRay integration.
 */
interface LmesXrayFields extends XrayCommonFields {
    assignee: {
        id: string;
    };
}

/**
 * Information for Adeo XRay integration.
 */
export interface AdeoXrayInfo {
    fields: AdeoXrayFields;
}

/**
 * Information for LMES XRay integration.
 */
export interface LmesXrayInfo {
    fields: LmesXrayFields;

    xrayFields: {
        testPlanKey: string;
    };
}

/**
 * Structure for XRay test results.
 */
export interface XrayResults {
    info: {
        summary: string;
        description: string;
    };
    tests: {
        testKey: string;
        comment: string;
        status: string;
        evidences: {
            data: string;
            filename: string;
            contentType: string;
        }[];
        steps: {
            status: string;
            comment: string;
        }[];
    }[];
}
