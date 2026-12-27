import { test, expect } from '../../fixtures/pageFixtures';
import { CustomerRegistrationData } from '../../pages/RegisterPage';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { executeQuery } from '../../utils/dbClient';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

type CustomerRow = RowDataPacket & {
    customer_id: number;
    firstname: string;
    lastname: string;
    email: string;
    status: number;
    date_added: Date | string;
};

const webAppUrl = process.env.WEB_APP_URL;
const adminUsername = process.env.ADMIN_USERNAME;
const adminPassword = process.env.ADMIN_PASSWORD;
const requiredDbConfig = ['DB_HOST', 'DB_USER', 'DB_NAME'] as const;

if (!webAppUrl) {
    throw new Error('WEB_APP_URL must be configured for the customer registration test.');
}
if (!adminUsername || !adminPassword) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be configured for the admin verification step.');
}
for (const key of requiredDbConfig) {
    if (!process.env[key]) {
        throw new Error(`${key} must be configured for the customer database verification.`);
    }
}

const adminUrl = new URL('admin/index.php', webAppUrl).toString();

test.describe('OpenCart customer UI, admin, and database validation', () => {
    test('Register customer and verify in admin and MySQL @master @db @end-to-end', async ({
        adminPage,
        homePage,
        registerPage
    }) => {
        const generatedCustomer = RandomDataUtil.generateCustomerRegistrationPayload();
        const customer: CustomerRegistrationData = {
            ...generatedCustomer,
            email: `${Date.now()}.${generatedCustomer.email}`
        };

        try {
            await test.step('1) Register a new customer through the frontend', async () => {
                await homePage.openRegistrationPage();
                expect(await registerPage.isRegistrationPageExists(),
                    'The customer registration form should be displayed.').toBeTruthy();

                await registerPage.register(customer);
                expect(await registerPage.isRegistrationSuccessful(),
                    'The registration confirmation should be displayed.').toBeTruthy();
            });

            await test.step('2) Find and validate the customer in the admin portal', async () => {
                await adminPage.login(adminUrl, adminUsername, adminPassword);
                expect(await adminPage.isDashboardVisible(),
                    'The configured admin credentials should open the dashboard.').toBeTruthy();

                await adminPage.openCustomers();
                await adminPage.searchCustomerByEmail(customer.email);
                expect(await adminPage.isCustomerVisible(customer.email),
                    'The newly registered customer should appear in the admin results.').toBeTruthy();
                expect(await adminPage.hasCustomerDetails(
                    customer.email,
                    customer.firstName,
                    customer.lastName
                ), 'The admin row should show the registered name and enabled status.').toBeTruthy();
            });

            await test.step('3) Validate the same customer in MySQL', async () => {
                const rows = await executeQuery<CustomerRow[]>(
                    `SELECT customer_id, firstname, lastname, email, status, date_added
                     FROM oc_customer
                     WHERE email = ?`,
                    [customer.email]
                );

                expect(rows, 'Exactly one database customer should match the unique email.').toHaveLength(1);
                expect(rows[0].firstname, 'The database first name should match the registration.').toBe(customer.firstName);
                expect(rows[0].lastname, 'The database last name should match the registration.').toBe(customer.lastName);
                expect(rows[0].email, 'The database email should match the registration.').toBe(customer.email);
                expect(rows[0].status, 'A newly registered customer should be enabled.').toBe(1);
                expect(rows[0].date_added, 'The customer creation timestamp should be present.').toBeTruthy();
            });
        } finally {
            await executeQuery<ResultSetHeader>(
                'DELETE FROM oc_customer WHERE email = ?',
                [customer.email]
            );
        }
    });
});
