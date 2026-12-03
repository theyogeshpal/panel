<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\location;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Validator;

class CollegeController extends Controller
{


    public function index()
    {
        $locations = location::all('id', 'location_name');

        if (request()->ajax()) {
            $colleges = College::with([
                'location' => function ($query) {
                    $query->with('country');
                }
            ])->get();
            return datatables()->of($colleges)
                ->setRowId(function ($college) {
                    return $college->id;
                })
                ->addColumn('location', function ($row) {
                    return $row->Location->location_name ?? "";
                })
                ->addColumn('country', function ($row) {
                    return $row->Location->Country->name ?? "";
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-college')) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-college')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.college.index', compact('locations'));
    }


    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */

    public function store(Request $request)
    {
        if (auth()->user()->can('store-college')) {
            $validator = Validator::make(
                $request->only('name', 'location_id','status'),
                [
                    'name' => 'required|unique:colleges,name,',
                    'location_id' => 'required|exists:locations,id',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            $data['name'] = $request->name;
            $data['location_id'] = $request->location_id;
            $data['status'] = $request->status;

            College::create($data);


            return response()->json(['success' => __('Data Added successfully.')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    /**
     * Display the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function show($id)
    {
        if (request()->ajax()) {
            $data = College::with('location.country')->findOrFail($id);

            return response()->json(['data' => $data]);
        }
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {

        if (request()->ajax()) {
            $data = College::findOrFail($id);

            return response()->json(['data' => $data]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {

        $logged_user = auth()->user();

        if ($logged_user->can('edit-college')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('name', 'location_id','status'),
                [
                    'name' => 'required|unique:colleges,name,' . $id,
                    'location_id' => 'required|exists:locations,id',
                    'status'  => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            $data['name'] = $request->name;
            $data['location_id'] = $request->location_id;
            $data['status'] = $request->status;
            College::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);

        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }


    }


    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-college')) {
            College::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }

        return response()->json(['success' => __('You are not authorized')]);

    }


    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-college')) {

            $college_id = $request['collegeIdArray'];
            $college = College::whereIntegerInRaw('id', $college_id);

            if ($college->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Institute/College/University')])]);
            } else {
                return response()->json(['error' => 'Error,selected users can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }

}


