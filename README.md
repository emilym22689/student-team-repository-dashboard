# GitHub Protfolio Card
--------------------------------------------------------------
# Objective 
Create a portfolio display widget that can be shared via a custom link. 

This web-application is intended to show off GitHub information in a simple, curated manner. 
By removing the excess information, the application will allow the layman to better understand the purpose of a repository at a high-level. 

The application will utilize webhooks to grab and save information from a user to a database. 

The application is planned to have the following structure:
- Layer 1: Simple widget with basic information and 2~4 repositories
- Layer 2: Expanded widget with that displays even more repositories OR more details on existing repos.
- Layer 3: Direct Link to the GitHub Profile. 

The application is using AWS S3, AWS Cloudfront, and AWS Lambda. 
Additionally, PostGRES is utilized for its database capabilities.
The authentication is handled by a GitHub OAuth application. 

The user should be able to do the following with the web-application:
1. Search a GitHub User on the homepage
1.1 Be given a GitHub User's repo-page directly via a link
2. Be able to browse publicly known information in a curated, simplified manner. 
3. Be able to click on a repository listed on the right-side of the page and view it in more detail. 
4. Be able to browse curated information of the selected repository that includes title, contribution, the instructions or explanations via the `read.me` file. 
5. Be able to directly go to the repository if enough interest is piqued. 




