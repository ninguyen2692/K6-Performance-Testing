import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';
import http from 'k6/http';

export default function () {
  // this is unique even in the cloud
  // const user = data[scenario.iterationInTest];
  // let data = { name: 'Bert' };
  // console.log("User: ",data);
  // console.log("scenario.iterationInTest: ",scenario.iterationInTest);

  const res = http.get('https://k6.io');
  const res2 = http.get('https://apache.org');

  const myObj = {
    name: 'Sy Dinh',
    age: 22,
    social: 'https://sydinh.com',
  };

  // myObj=JSON.parse(myObj);

  // console.log("myObj: ",typeof myObj);
  // console.log("myObj: ",myObj);

  // console.log("Content of body",res.body)
}