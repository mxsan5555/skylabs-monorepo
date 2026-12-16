# Personal Details: original description

The developer's own words, kept unedited. The working spec is [customer-personal-details.md](customer-personal-details.md).

Taken from Tab 1 of [customer-source.md](../customer-source.md):

My Account
Tab 1 - Personal Details
Section 1: Personal
Photo / Upload / Mandatory
First Name / Text Field / Mandatory
Last Name / Text Field / Mandatory
DOB / Text Field / Mandatory
Email / Text Field / Mandatory
Phone / Text Field / Mandatory
Emergency Phone / Text Field / Mandatory
Gender / Dropdown / Mandatory
Marital Status / Dropdown / Optional
Languages / Checkboxes / Mandatory (hindi,bengali,bhojpuri,marathi,rajasthani,telugu,tamil,malayam,kannad,english,others(text fields))
Religion / Dropdown / Optional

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
Other : (Can be multiple) 
- Address 1  / Text Field / Mandatory
- Address 2  / Text Field / Optional
- City  / Text Field / Mandatory
- State  / Dropdown / Mandatory
- Pincode  / Text Field / Mandatory

Section 3: Bank (Collect Payment or use for refund)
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

Answers given during /feature questions:

- "religion and marital status(optional),"
- "a) Add an optional Religion dropdown , marital status will also be optional."
- "must have section is correct, in must not section remove 2, 3, 6"
