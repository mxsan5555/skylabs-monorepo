# Customer: original description

The developer's own words, kept unedited. The working spec is [customer.md](customer.md).

Since we've done our page work for add a driver now it's a time for creating another page this is for regard customer A customer is a person who registers just like a driver was getting registered through his email ID or phone number once he register he can search any driver as per his requirement and he can select a specific driver for his one location or for any other location based off how many locations he added as a personal purpose as a family purpose or any other purpose The biggest challenge with customer side is we won't give a same experience as driver had about for languages like and dislike or kind of job as driver wanted similar customer also can have the option so the biggest challenge I feel about booking section part of when booking request generate then nearby driver should accept and once he accept then there will be a approximately time traveling and both party can see how much time it will take for rage and once they reach once the driver reach then customer can start his journey from that location and everything will be trackable through the system sometime we can face situation where customers request for wait which will become as a extra charge for the waiting and if customer can sell instead of waiting then the refund process we have to be understand similarly if driver was in middle and he canceled then refund process we have to be calculate these type of situation We can see many time we either driver can face or customer can face and sometime a trip was already started and driver either rejected or canceled or customer rejected or canceled and now they are discussing about for the payment plus both party either driver or customer they can see their history and while seeing the history they can see how many jobs it has completed what are the upcoming job from each user perspective a customer can see as per his information and driver can see his as per his requirement perspective So make a new page as customer and whatever I discussed add those over here Also creator features as per the required 

Customer
Login + Register: Email / Phone No.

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

Tab 2 - Driver Preferences
Near by / Text Field / Optional
Job / Checkbox / Optional (Hrs, Full Day, Day time, Night Time, 1-3Day, More than 5 Days, More then 30 Days) 
Language / Checkbox / Optional 
Vehicle / Checkbox / Optional (2 wheeler, 3 wheeler, car, bus, truck, heavy vehicle, industrial vehicle, other)
Location / Checkbox / Optional (Prefer State Dropdown - Can multiple state select)



My Booking (History)

1. Current (Pending)
- Driver photo
- Start Location
- Forcast Lcoation 
- Start Time
- End Time (Estimated)
- Trip Late Start: 
- Cost (Real cost based on job done, include taxes and other charges)
- Status: Pending/Running

2. Compeleted

3. Upcoming
