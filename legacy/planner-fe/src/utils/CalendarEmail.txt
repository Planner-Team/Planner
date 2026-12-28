// For start using Post Office you need to add apikey as a header!
interface CalendarInviteProps {
    recipients: string | string[],
    subject: string,
    text: string,
    startTime: string,
    endTime: string,
    location: string
}
 export const createCalendarInvite = async (props: CalendarInviteProps) => {
    try{
        const recipientsString = Array.isArray(props.recipients)
        ? props.recipients.join(', ')
        : props.recipients;

        const data = {
            "mail": {
                "from": "planner@example.local",
                "to": recipientsString,
                "subject": props.subject,
                "text": props.text,
                "html": `<div><h2>New Mail</h2><p>Hey, ${props.text}</p><img src=\"cid:MailImage\" style=\"width:400px;height:400px\"/></div>`
            },
            "calendarEvent": {
                "startTime": props.startTime,
                "endTime": props.endTime,
                "location": props.location,
            }
        }

        const response = await fetch('https://post-office.example.local/mail/send/calendar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': process.env.outLook_key || ""
            },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        return result.status
    } catch(error){
        console.error("can not send invition ", error);
        return 500
    }
}