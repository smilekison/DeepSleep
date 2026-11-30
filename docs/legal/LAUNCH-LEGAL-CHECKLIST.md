# Legal and Platform Launch Checklist

This checklist is a product-engineering control, not legal advice or a compliance certification.

## Controller and product identity

- [ ] Identify the legal entity/person operating DeepSleep and the data controller.
- [ ] Publish a working privacy contact and support contact.
- [ ] Identify target launch countries and obtain local legal review.
- [ ] Decide whether the app is limited to adults (18+) at launch and implement age-related safeguards.
- [ ] Document whether any intended claims or functionality could bring the product within medical-device or other regulated-product rules.

## Privacy and data protection

- [ ] Map every data category, source, purpose, legal basis and recipient.
- [ ] Assess whether sleep-related inferences are special-category health data under applicable law; document Article 6 and Article 9 positions for EU/EEA processing.
- [ ] Complete DPIA screening and a DPIA where required.
- [ ] Review ePrivacy/cookie/device-access rules and local audio-recording/bystander consent laws.
- [ ] Approve the privacy notice, retention schedule, deletion process and rights-handling workflow.
- [ ] Complete processor/subprocessor review and transfer safeguards before enabling any network processing.
- [ ] Test data access, export, correction, deletion and consent withdrawal where applicable.
- [ ] Establish security incident and personal-data-breach response procedures.

## Apple App Store

- [ ] Microphone purpose string accurately explains overnight sound analysis.
- [ ] App Privacy disclosures match actual collection and sharing behaviour.
- [ ] Privacy policy URL and support URL are live and accurate.
- [ ] Background audio use is justified and recording is user-initiated, visible and stoppable.
- [ ] Health claims and screenshots accurately describe tested functionality.
- [ ] Reviewer notes explain the recording flow and how to stop/delete a session.

## Google Play

- [ ] Runtime microphone permission and foreground-service declarations match actual behaviour.
- [ ] Foreground service type and notification comply with the target Android API.
- [ ] Data safety declarations match actual collection, processing, sharing and deletion.
- [ ] Prominent disclosure appears before sensitive data access when required by Play policy.
- [ ] Privacy policy and account/data deletion requirements are satisfied for the final account model.

## Release gate

No store submission until every applicable item has an owner, evidence and sign-off. Do not declare the app “GDPR compliant” or “globally compliant” based solely on this checklist.
