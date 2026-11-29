export function validateForm(data) {
    console.log("Validating...");
    console.log(data);

    // Store error messages in an array
    const errors = [];

    // validate first name
    if(data.fname === "") {
        errors.push("First name must be provided.");
    }

    // validate last name
    if(data.lname === "") {
        errors.push("Last name must be provided.");
    }

    // validate meeting method
    const validMeeting = ['In-person', 'Online', 'Other'];
    if(!validMeeting.includes(data.meet)) {
        errors.push("Meeting method must be selected.");
    }

    // validate mail format (if mailing list is selected)
    if(data.mailingList === "Yes") {
        const validFormat = ['HTML', 'Text'];
        if(!validFormat.includes(data.form)) {
        errors.push("HTML or text must be specified.");
        }
    }

    // Return result
    console.log(errors);
    return {
        isValid: errors.length === 0,
        errors
    };
}