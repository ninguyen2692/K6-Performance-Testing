import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';
import http from 'k6/http';

export default function () {
  // this is unique even in the cloud
  // const user = data[scenario.iterationInTest];
  // let data = { name: 'Bert' };
  // console.log("User: ",data);
  // console.log("scenario.iterationInTest: ",scenario.iterationInTest);

  const res01 = http.get('http://localhost:5000/login?returnUrl=%2F');

  const myObj = {
    "users": [
      {
        "name": "Name 1",
        "password": "password 1"
      },
      {
        "name": "Name 2",
        "password": "password 2"
      },
      {
        "name": "Name 3",
        "password": "password 3"
      }
    ]
  };

  console.log("user: ", myObj.users[1]);
  console.log("name is: ", myObj.users[1].name);
  console.log("password is: ", myObj.users[1].password);
}