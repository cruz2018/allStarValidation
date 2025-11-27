export class TestConstants {
    public static CONFIG_ENVIRONMENT: string = `${process.env.NODE_ENV}`;
    public static LDAP_USER: string = `${process.env.QA_USER_ROBOT}`;
    public static LDAP_PASS: string = `${process.env.QA_PASS_ROBOT}`;

    public static readonly PATH_RESOURCES_FILES: string = 'src/resources/';
    public static readonly PATH_JSON_FILES: string = `${TestConstants.PATH_RESOURCES_FILES}jsonFiles/`;
}
