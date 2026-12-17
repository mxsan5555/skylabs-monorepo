# Add a Driver: original descriptions

The developer's own words, kept unedited. The working spec is [add-a-driver.md](add-a-driver.md).

Add a driver Let me share the description this add a driver feature will be controlled by data operator what that's mean basically any driver can get enrolled with our mirror driver application with three way 1 is data entry operator by on over call he can capture the data of the driver and then add it into the system second marketing people visit different location for adding drivers into this 3rd is driver can itself log in and fill the application and finish his job In all case say yes Sir the driver will be get created and but the case will be pen pending because first after application he have to repay initial amount could be ₹500 and then he have to be go through with the documentation before completing documentation he cannot do anything documentation comes in a different segment one is education document 2nd is health document 3rd is about driver police verification what is about any employer or employment related document as a past history perspective and from our side from backhand side we have a role called as KYC validator He will review his old document if documents are good enough then it will be turned status as a KYC completed and then admin will activate or deactivate if KYC is not cleared or not completed then he will get remindation reminder about for So what documents are missing and how soon he can finish it Once it's all done driver will be become active and that activation will help him to get login and see his portal or you can say landing page Now that landing page can be visible by many other roles like a customer can see the driver with very specific information then driver itself can see his profile then admin super admin data entry operator KYC validator sales and marketing and Support all roles can see his profile But the biggest problem or the catch is especially when mirror driver stops seeing his profile so we need to make sure who can see what it's not main data entry operator can see everything about that driver OK .

### Field list (2026-12-11)

Tab 1 - Personal Details
Section 1: Personal
Photo / Upload / Mandatory
First Name / Text Field / Mandatory
Last Name / Text Field / Mandatory
DOB / Text Field / Mandatory
Email / Text Field / Mandatory
Phone / Text Field / Mandatory
Emergency Phone / Text Field / Mandatory

Father First Name / Text Field / optional
Father Last Name / Text Field / optional
Mother First Name / Text Field / optional
Mother First Name / Text Field / optional

Gender / Dropdown / Mandatory
Marital Status / Dropdown / Optional
Languages / Checkboxes / Mandatory (hindi,bengali,bhojpuri,marathi,rajasthani,telugu,tamil,malayam,kannad,english,others(text fields))
Religion / Dropdown / Optional

Insurance Company / Text Field / Optional
Insurance Name / Text Field / Optional
Insurance Number / Text Field / Optional
Insurance Expire / Text Field / Optional

Section 2: Address
Current: 
- Address 1  / Text Field / Mandatory
- Address 2  / Text Field / Optional
- City  / Text Field / Mandatory
- State  / Dropdown / Mandatory
- Pincode  / Text Field / Mandatory
Permanent:
- Address 1  / Text Field / Mandatory
- Address 2  / Text Field / Optional
- City  / Text Field / Mandatory
- State  / Dropdown / Mandatory
- Pincode  / Text Field / Mandatory

Section 3: Health
- Height  / Text Field / Optional
- Weight  / Text Field / Optional
- Blood Group  / Dropdown / Optional
- Eye Vision  / Dropdown / Optional

Section 4: Bank (Collect Payment)
- UPI Transfers
-- UPI ID (VPA)
-- OR Registered Mobile Number: Linked to your UPI-enabled bank account
-- OR QR Code: Generated directly from your banking/UPI app

- NEFT / RTGS / IMPS Bank Transfers
- Account Holder’s Name: Exact name as printed on your bank passbook/statement
- Bank Account Number: Your full account number
- IFSC Code: The 11-character alphanumeric Indian Financial System Code specific to your home branch (e.g., SBIN0001234 or IDIB000A123)
- Account Type: Savings or Current (some banking apps ask the sender to select this)
- Bank Name & Branch Name: Optional in most apps once IFSC is entered, though helpful for confirmation

Section 5: Education (Optional)
- Highiest Qualification / Dropdown / Optional (None, Primary, 10th, 12th, Graducation, Post Graducation or Above, Diploma, Degree)
-- Institution or School Name / Text Field / Optional
-- Completion Date / Text Field / Optional
-- Upload Education Document

Section 6: Employment (Optional)
Employer Name  / Text Field / Optional 
Start Date  / Text Field / Optional
End Date  / Text Field / Optional

Tab 2 - Document
Document Type / Dropdown / Mandatory (Personal-Address (Aadhar Card, PAN Card, Voter ID, Passport), Personal-Health (Vision, Blood, Insurance), Personal-Education, Personal-Employment, Personal-Bank, Police Verification, Driving License)
Document Name / Text Field / Mandatory
Upload doc. / Upload / Mandatory
Note: Must enter issue date and expire for passport, insurance, driver license, policy verification)

Tab 3 - Job Preferences
Near by / Text Field / Optional
Job / Checkbox / Optional (Hrs, Full Day, Day time, Night Time, 1-3Day, More than 5 Days, More then 30 Days) 
Language / Checkbox / Optional 
Vehicle / Checkbox / Optional (2 wheeler, 3 wheeler, car, bus, truck, heavy vehicle, industrial vehicle, other)
Location / Checkbox / Optional (Prefer State Dropdown - Can multiple state select)

### Onboarding workflow (2026-12-11)

As we know, we have two way a driver can become a member for us. One is offline he will come and then data entry operator will fill his application. He will pay X money and he will agree for the terms and condition. When it's done, then the status will change as under review and it will be forwarded by data entry operator for KYC validation. Data entry operator will select the person from a drop down who will be become as a KYC validator. We have certain roles assigned as a KYC validator and those names will be shown in that drop down. After that, he will assign that application to the KYC validator. And after KYC validator see all the document, validate all the document, then then it will pass to the either on success case it will be passed to the admin or super admin for activate this driver. If KYC failed because of wrong document or other information wrong, then KYC validator can write a notification for each point why it was failed and what need to be corrected kind of input text area. Similar way, when a driver through online, he will register himself by giving his phone or email detail. Then on his dashboard, he will see a create application button. He will create his application just like as data entry operator was doing and he can pay online plus he can become agree on this. And the moment he done this, then he will submit his application. That application will come to the data entry operator and the data entry operator will review and then assign a KYC validator for his application and the same journey will begin again. This is for new driver either from online or offline. But when we have a situation where we have existing driver and his status is active, in that situation, if he editing any his detail from the application or either data entry operator is update editing his data, then again the loop will start regards for validating. If the data is just relate with minor changes, then data entry operator can review and accept. But if the data relate with the document and that needed KYC validation again, then the KYC it will pass to the KYC validator and again loop will start as per the KYC validator. Regard for this both new and existing driver scenario cases, we need to cover all possible situation. Kindly note down this for add a driver.
